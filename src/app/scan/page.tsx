"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  PencilLine,
  Printer,
  QrCode,
  Send,
  ShieldAlert,
  Smartphone,
  UserX,
  X,
} from "lucide-react";
import { QrScannerCamera } from "@/components/QrScannerCamera";
import { CheckInOutcome, useGymPulse } from "@/lib/gympulse-store";
import { downloadAttendanceRegisterPdf } from "@/lib/pdf-generator";
import { getStudioWallQrPayload, playGateChime } from "@/lib/wall-qr";

type ScanTab = "wall_qr" | "member_scan" | "staff_scan";
type RegisterView = "today" | "monthly" | "peak" | "absent";

export default function ScanAttendancePage() {
  const {
    gym,
    user,
    members,
    attendance,
    checkInMember,
    checkInViaWallQr,
    addManualAttendanceCorrection,
    sendWhatsAppReminder,
  } = useGymPulse();

  const [scanTab, setScanTab] = useState<ScanTab>(
    user?.role === "member" ? "member_scan" : "wall_qr"
  );
  const [registerView, setRegisterView] = useState<RegisterView>("today");

  // Permanent Static Wall QR Poster
  const wallQrPayload = getStudioWallQrPayload(gym.id);
  const [wallQrImg, setWallQrImg] = useState("");

  // Member Phone Scan (no OTP needed after 1-time Google signup)
  const [selectedMemberId, setSelectedMemberId] = useState(
    user?.memberId ?? members[0]?.id ?? ""
  );
  const [memberCameraOpen, setMemberCameraOpen] = useState(false);

  // Staff Scan Member QR
  const [staffCameraOpen, setStaffCameraOpen] = useState(false);
  const [staffInput, setStaffInput] = useState("");

  // Gate Outcome Banner
  const [outcome, setOutcome] = useState<CheckInOutcome | null>(null);
  const [nudgeMsg, setNudgeMsg] = useState<string | null>(null);

  // Manual Correction Modal
  const [showCorrection, setShowCorrection] = useState(false);
  const [corrMemberId, setCorrMemberId] = useState(members[0]?.id ?? "");
  const [corrDate, setCorrDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [corrTime, setCorrTime] = useState("07:30");
  const [corrReason, setCorrReason] = useState("");
  const [corrError, setCorrError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.memberId) {
      setSelectedMemberId(user.memberId);
    }
  }, [user?.memberId]);

  useEffect(() => {
    QRCode.toDataURL(wallQrPayload, {
      width: 420,
      margin: 2,
      color: { dark: "#0E1116", light: "#FFFFFF" },
    })
      .then(setWallQrImg)
      .catch(() => {});
  }, [wallQrPayload]);

  const applyOutcome = (res: CheckInOutcome) => {
    setOutcome(res);
    if (res.ok) {
      playGateChime(res.gateResult === "amber" ? "warning" : "success");
    } else {
      playGateChime("error");
    }
  };

  const handleMemberWallScan = (decodedPayload: string) => {
    setMemberCameraOpen(false);
    const targetId = user?.memberId ?? selectedMemberId;
    const res = checkInViaWallQr(targetId, decodedPayload);
    applyOutcome(res);
  };

  const handleStaffVerify = (tokenOrPhone: string) => {
    setStaffCameraOpen(false);
    const res = checkInMember(tokenOrPhone, "staff_scan");
    applyOutcome(res);
    if (res.ok) setStaffInput("");
  };

  const handleDownloadWallPoster = () => {
    if (!wallQrImg) return;
    const link = document.createElement("a");
    link.href = wallQrImg;
    link.download = `${gym.name.toLowerCase().replace(/\s+/g, "-")}-wall-qr.png`;
    link.click();
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const todayLogs = useMemo(
    () => attendance.filter((a) => a.date === todayStr),
    [attendance, todayStr]
  );

  const currentMonthDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return {
      year,
      month,
      label: now.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      days: Array.from({ length: daysInMonth }, (_, i) => i + 1),
    };
  }, []);

  const attendanceSet = useMemo(() => {
    const map = new Set<string>();
    for (const a of attendance) {
      map.add(`${a.memberId}::${a.date}`);
    }
    return map;
  }, [attendance]);

  const peakHours = useMemo(() => {
    const buckets: { hour: number; label: string; count: number }[] = [];
    for (let h = 5; h <= 22; h += 1) {
      const label = h === 12 ? "12P" : h > 12 ? `${h - 12}P` : `${h}A`;
      buckets.push({ hour: h, label, count: 0 });
    }
    for (const a of attendance) {
      const hr = new Date(a.checkedInAt).getHours();
      const b = buckets.find((x) => x.hour === hr);
      if (b) b.count += 1;
    }
    const max = Math.max(1, ...buckets.map((b) => b.count));
    return { buckets, max };
  }, [attendance]);

  const absent7Days = useMemo(() => {
    const cutoffMs = Date.now() - 7 * 86400000;
    return members
      .filter((m) => m.status !== "paused" && m.status !== "expired")
      .map((m) => {
        const logs = attendance.filter((a) => a.memberId === m.id);
        const latest = logs[0];
        const latestMs = latest ? new Date(latest.checkedInAt).getTime() : 0;
        const daysSince = latest
          ? Math.floor((Date.now() - latestMs) / 86400000)
          : 99;
        return { member: m, lastDate: latest?.date ?? "Never", daysSince, latestMs };
      })
      .filter((x) => x.latestMs < cutoffMs)
      .sort((a, b) => b.daysSince - a.daysSince);
  }, [members, attendance]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCorrError(null);
    const res = addManualAttendanceCorrection({
      memberId: corrMemberId,
      date: corrDate,
      time: corrTime,
      reason: corrReason,
    });
    if (!res.ok) {
      setCorrError(res.error ?? "Could not save correction.");
      return;
    }
    setCorrReason("");
    setShowCorrection(false);
    setOutcome({
      ok: true,
      gateResult: res.record?.gateResult ?? "green",
      record: res.record,
      message: `Manual correction saved for ${res.record?.memberName}.`,
    });
  };

  const handleExportExcel = () => {
    const rows = attendance.map((a) => ({
      Date: a.date,
      Time: new Date(a.checkedInAt).toLocaleTimeString("en-IN"),
      Member: a.memberName,
      Method: a.method,
      GateResult: a.gateResult,
      Reason: a.correctionReason ?? "",
      RecordedBy: a.recordedBy,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");
    XLSX.writeFile(wb, "gympulse-attendance-register.xlsx");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Wall QR Attendance Register
          </h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">
            Print &amp; stick the permanent Wall QR at reception — members sign
            up once with Google and scan daily
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCorrection(true)}
            className="gp-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <PencilLine className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            Manual Correction
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="gp-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            Excel
          </button>
          <button
            type="button"
            onClick={() =>
              void downloadAttendanceRegisterPdf(
                gym,
                members,
                attendance,
                currentMonthDays.label
              )
            }
            className="gp-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            PDF
          </button>
        </div>
      </div>

      {/* Gate Result Banner */}
      {outcome && (
        <div
          role="status"
          className={`no-print flex items-center gap-4 rounded-2xl border-2 p-5 ${
            outcome.gateResult === "green"
              ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
              : outcome.gateResult === "amber"
              ? "border-amber-400 bg-amber-500/15 text-amber-300"
              : "border-rose-500 bg-rose-500/15 text-rose-300"
          }`}
        >
          {outcome.gateResult === "green" ? (
            <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" />
          ) : outcome.gateResult === "amber" ? (
            <AlertTriangle className="h-8 w-8 shrink-0 text-amber-400" />
          ) : (
            <ShieldAlert className="h-8 w-8 shrink-0 text-rose-400" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-extrabold uppercase tracking-wide">
              {outcome.gateResult === "green"
                ? "GREEN · ENTRY ALLOWED"
                : outcome.gateResult === "amber"
                ? "AMBER · DUE SOON"
                : "RED · ENTRY BLOCKED"}
            </p>
            <p className="mt-0.5 text-sm font-medium">{outcome.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setOutcome(null)}
            className="rounded-full p-1.5 hover:bg-black/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3 Scanner Mode Tabs */}
      <section className="gp-card p-5">
        <div className="no-print mb-5 grid grid-cols-3 gap-2 rounded-2xl bg-[var(--bg-elevated)] p-1.5">
          {[
            { id: "wall_qr" as ScanTab, label: "Printable Wall QR" },
            { id: "member_scan" as ScanTab, label: "Member Phone Scan" },
            { id: "staff_scan" as ScanTab, label: "Staff Scan Member" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setScanTab(t.id)}
              className={`min-h-[42px] rounded-xl px-2 text-xs font-bold transition-all ${
                scanTab === t.id
                  ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {scanTab === "wall_qr" && (
          <div className="grid items-center gap-6 md:grid-cols-12">
            <div className="flex flex-col items-center justify-center md:col-span-5">
              <div className="rounded-3xl border-4 border-[var(--accent-lime)]/40 bg-white p-5 text-center shadow-xl">
                {wallQrImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={wallQrImg}
                    alt="Permanent Studio Wall QR"
                    className="h-56 w-56"
                  />
                ) : (
                  <QrCode className="h-56 w-56 text-slate-900" />
                )}
                <p className="mt-2 font-display text-sm font-extrabold text-slate-900">
                  {gym.name}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  Scan to Mark Daily Attendance
                </p>
              </div>
            </div>

            <div className="no-print space-y-4 md:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-lime)]/15 px-3.5 py-1.5 text-xs font-bold text-[var(--accent-lime)]">
                <QrCode className="h-4 w-4" />
                Permanent Static Entrance QR
              </span>

              <h2 className="font-display text-xl font-extrabold">
                Print &amp; Stick at Gym Reception
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                This QR code never expires. Print it once and stick it on your
                front desk or entrance wall. Members who signed in once with
                Google simply scan it with their phone for instant attendance.
              </p>

              <p className="tabular-nums text-xs text-[var(--text-muted)]">
                Wall Code: <code className="font-bold">{wallQrPayload}</code>
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="gp-btn-lime inline-flex items-center gap-2 px-5 py-2.5 text-xs"
                >
                  <Printer className="h-4 w-4" />
                  Print Wall QR Poster
                </button>
                <button
                  type="button"
                  onClick={handleDownloadWallPoster}
                  className="gp-btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-xs"
                >
                  <Download className="h-4 w-4" />
                  Download PNG
                </button>
              </div>
            </div>
          </div>
        )}

        {scanTab === "member_scan" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                  Signed-In Member Profile
                </label>
                <select
                  value={user?.memberId ?? selectedMemberId}
                  disabled={Boolean(user?.role === "member" && user.memberId)}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="gp-input w-full px-3.5 text-sm font-semibold"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => setMemberCameraOpen((p) => !p)}
                  className="gp-btn-ghost flex-1 px-4 text-xs"
                >
                  <Camera className="mr-1.5 inline h-4 w-4" />
                  {memberCameraOpen ? "Close Camera" : "Open Camera"}
                </button>
                <button
                  type="button"
                  onClick={() => handleMemberWallScan(wallQrPayload)}
                  className="gp-btn-lime flex-1 px-4 text-xs"
                >
                  <Smartphone className="mr-1.5 inline h-4 w-4" />
                  Scan Stuck Wall QR
                </button>
              </div>
            </div>

            {memberCameraOpen && (
              <QrScannerCamera
                onScanSuccess={handleMemberWallScan}
                onClose={() => setMemberCameraOpen(false)}
              />
            )}
          </div>
        )}

        {scanTab === "staff_scan" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={staffInput}
                onChange={(e) => setStaffInput(e.target.value)}
                placeholder="Enter Member QR (GP-QR-1001) or 10-digit phone..."
                className="gp-input min-w-[220px] flex-1 px-3.5 text-sm"
              />
              <button
                type="button"
                onClick={() => handleStaffVerify(staffInput)}
                className="gp-btn-lime px-5 text-xs"
              >
                Verify Member QR
              </button>
              <button
                type="button"
                onClick={() => setStaffCameraOpen((p) => !p)}
                className="gp-btn-ghost px-4 text-xs"
              >
                <Camera className="mr-1.5 inline h-4 w-4" />
                Camera
              </button>
            </div>

            {staffCameraOpen && (
              <QrScannerCamera
                onScanSuccess={handleStaffVerify}
                onClose={() => setStaffCameraOpen(false)}
              />
            )}

            <div className="flex flex-wrap gap-2">
              {(() => {
                const activeCandidate =
                  members.find(
                    (m) =>
                      m.status === "active" &&
                      !todayLogs.some((t) => t.memberId === m.id)
                  ) ?? members[0];
                const dueSoonCandidate = members.find(
                  (m) => m.status === "due_soon"
                );
                const overdueCandidate = members.find(
                  (m) => m.status === "overdue"
                );
                const duplicateCandidate = todayLogs[0]
                  ? members.find((m) => m.id === todayLogs[0].memberId)
                  : members[0];

                return [
                  activeCandidate && {
                    label: `Test Active (${activeCandidate.fullName.split(" ")[0]})`,
                    code: activeCandidate.qrToken,
                  },
                  dueSoonCandidate && {
                    label: `Test Due Soon (${dueSoonCandidate.fullName.split(" ")[0]})`,
                    code: dueSoonCandidate.qrToken,
                  },
                  overdueCandidate && {
                    label: `Test Overdue (${overdueCandidate.fullName.split(" ")[0]})`,
                    code: overdueCandidate.qrToken,
                  },
                  duplicateCandidate && {
                    label: `Test Duplicate (${duplicateCandidate.fullName.split(" ")[0]})`,
                    code: duplicateCandidate.qrToken,
                  },
                ]
                  .filter(Boolean)
                  .map((btn) => (
                    <button
                      key={btn!.label}
                      type="button"
                      onClick={() => handleStaffVerify(btn!.code)}
                      className="gp-btn-ghost px-3.5 py-1.5 text-xs"
                    >
                      {btn!.label}
                    </button>
                  ));
              })()}
            </div>
          </div>
        )}
      </section>

      {/* 4 Attendance Register Views */}
      <section className="no-print gp-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex flex-wrap gap-2">
            {[
              {
                id: "today" as RegisterView,
                label: `Who Came Today (${todayLogs.length})`,
                icon: CheckCircle2,
              },
              { id: "monthly" as RegisterView, label: "Monthly Grid", icon: Calendar },
              { id: "peak" as RegisterView, label: "Peak Hours", icon: BarChart3 },
              {
                id: "absent" as RegisterView,
                label: `Absent 7+ Days (${absent7Days.length})`,
                icon: UserX,
              },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setRegisterView(v.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold ${
                    registerView === v.id
                      ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                      : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        {nudgeMsg && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--accent-lime)]/10 px-5 py-2.5 text-xs font-semibold text-[var(--accent-lime)]">
            {nudgeMsg}
          </div>
        )}

        {registerView === "today" && (
          <div className="divide-y divide-[var(--border-subtle)]">
            {todayLogs.length === 0 ? (
              <p className="px-5 py-6 text-xs text-[var(--text-muted)]">
                No check-ins recorded today yet.
              </p>
            ) : (
              todayLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between px-5 py-3.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        log.gateResult === "green"
                          ? "bg-emerald-400"
                          : log.gateResult === "amber"
                          ? "bg-amber-400"
                          : "bg-rose-400"
                      }`}
                    />
                    <div>
                      <p className="text-sm font-bold">{log.memberName}</p>
                      <p className="text-[var(--text-muted)]">
                        {log.method === "wall_qr"
                          ? "Wall QR Scan"
                          : log.method.replace("_", " ")}{" "}
                        · Recorded by {log.recordedBy}
                        {log.correctionReason ? ` · ${log.correctionReason}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="tabular-nums font-bold text-[var(--text-muted)]">
                    {new Date(log.checkedInAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {registerView === "monthly" && (
          <div className="overflow-x-auto p-4">
            <p className="mb-3 text-xs font-semibold text-[var(--text-muted)]">
              {currentMonthDays.label}
            </p>
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="text-[var(--text-muted)]">
                  <th className="sticky left-0 bg-[var(--bg-surface)] py-2 pr-3 font-bold">
                    Member
                  </th>
                  {currentMonthDays.days.map((d) => (
                    <th key={d} className="tabular-nums px-1 text-center">
                      {d}
                    </th>
                  ))}
                  <th className="pl-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {members.map((m) => {
                  let count = 0;
                  return (
                    <tr key={m.id}>
                      <td className="sticky left-0 whitespace-nowrap bg-[var(--bg-surface)] py-2 pr-3 font-semibold">
                        {m.fullName}
                      </td>
                      {currentMonthDays.days.map((d) => {
                        const dateKey = `${currentMonthDays.year}-${String(
                          currentMonthDays.month + 1
                        ).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const present = attendanceSet.has(`${m.id}::${dateKey}`);
                        if (present) count += 1;
                        return (
                          <td key={d} className="px-1 text-center">
                            {present ? (
                              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-lime)]" />
                            ) : (
                              <span className="text-[var(--text-muted)] opacity-30">
                                ·
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="tabular-nums pl-3 text-right font-bold">
                        {count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {registerView === "peak" && (
          <div className="p-5">
            <p className="mb-4 text-xs text-[var(--text-muted)]">
              Check-in distribution from 5:00 AM to 10:00 PM
            </p>
            <div className="flex h-44 items-end gap-1.5 overflow-x-auto pb-2">
              {peakHours.buckets.map((b) => {
                const pct = Math.max(
                  6,
                  Math.round((b.count / peakHours.max) * 100)
                );
                return (
                  <div
                    key={b.hour}
                    className="flex min-w-[26px] flex-1 flex-col items-center gap-1"
                  >
                    <span className="tabular-nums text-[10px] font-bold">
                      {b.count}
                    </span>
                    <div className="flex h-28 w-full items-end rounded-lg bg-[var(--bg-elevated)] p-0.5">
                      <div
                        className="w-full rounded-md bg-[var(--accent-lime)]"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {registerView === "absent" && (
          <div className="divide-y divide-[var(--border-subtle)]">
            {absent7Days.length === 0 ? (
              <p className="px-5 py-6 text-xs text-[var(--text-muted)]">
                All active members checked in within the last 7 days!
              </p>
            ) : (
              absent7Days.map(({ member, lastDate, daysSince }) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="text-sm font-bold">{member.fullName}</p>
                    <p className="tabular-nums text-[var(--text-muted)]">
                      Last check-in: {lastDate} (
                      {daysSince === 99 ? "Never" : `${daysSince}d ago`})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await sendWhatsAppReminder(
                        member.id,
                        "on_due",
                        "en"
                      );
                      setNudgeMsg(
                        res.ok
                          ? `Sent check-in nudge to ${member.fullName}.`
                          : res.error ?? "Member opted out of WhatsApp."
                      );
                    }}
                    className="gp-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                  >
                    <Send className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                    Nudge on WA
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Manual Attendance Correction Modal */}
      {showCorrection && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleManualSubmit}
            className="gp-card w-full max-w-md space-y-3.5 p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">
                Manual Attendance Correction
              </h2>
              <button
                type="button"
                onClick={() => setShowCorrection(false)}
                className="rounded-full p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <select
              value={corrMemberId}
              onChange={(e) => setCorrMemberId(e.target.value)}
              className="gp-input w-full px-3 text-sm font-semibold"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} (+91 {m.phone})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={corrDate}
                onChange={(e) => setCorrDate(e.target.value)}
                className="tabular-nums gp-input px-3 text-xs"
              />
              <input
                type="time"
                required
                value={corrTime}
                onChange={(e) => setCorrTime(e.target.value)}
                className="tabular-nums gp-input px-3 text-xs"
              />
            </div>

            <input
              type="text"
              required
              value={corrReason}
              onChange={(e) => setCorrReason(e.target.value)}
              placeholder="Reason (e.g. Member forgot phone at home)"
              className="gp-input w-full px-3.5 text-sm"
            />

            {corrError && (
              <p className="text-xs font-semibold text-rose-400">{corrError}</p>
            )}

            <button type="submit" className="gp-btn-lime w-full text-sm">
              Save Manual Entry
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
