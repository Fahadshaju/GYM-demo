"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  QrCode,
  Receipt,
  ShieldCheck,
  Sun,
  UserCheck,
  XCircle,
  Zap,
} from "lucide-react";
import { QrScannerCamera } from "@/components/QrScannerCamera";
import { CheckInOutcome, useGymPulse } from "@/lib/gympulse-store";
import { downloadPaymentReceiptPdf } from "@/lib/pdf-generator";
import { getStudioWallQrPayload, playGateChime } from "@/lib/wall-qr";

type MemberTab = "checkin" | "pass" | "fees";

export default function MemberAppPage() {
  const router = useRouter();
  const {
    isHydrated,
    gym,
    members,
    attendance,
    payments,
    user,
    theme,
    toggleTheme,
    checkInViaWallQr,
    logout,
  } = useGymPulse();

  const [tab, setTab] = useState<MemberTab>("checkin");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState("");
  const [scanResult, setScanResult] = useState<CheckInOutcome | null>(null);
  const [todayIso, setTodayIso] = useState("");

  useEffect(() => {
    setTodayIso(new Date().toISOString().split("T")[0]);
  }, []);

  const member = useMemo(() => {
    if (!user) return undefined;
    if (user.memberId) {
      const byId = members.find((m) => m.id === user.memberId);
      if (byId) return byId;
    }
    if (user.phone) {
      const digits = user.phone.replace(/\D/g, "").slice(-10);
      const byPhone = members.find(
        (m) => m.phone.replace(/\D/g, "").slice(-10) === digits
      );
      if (byPhone) return byPhone;
    }
    return user.role !== "member" ? members[0] : undefined;
  }, [members, user]);

  useEffect(() => {
    if (!member) return;
    QRCode.toDataURL(member.qrToken, {
      width: 240,
      margin: 1,
      color: { dark: "#0E1116", light: "#FFFFFF" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [member]);

  const handleWallScan = (payload: string) => {
    if (!member) return;
    const outcome = checkInViaWallQr(member.id, payload);
    playGateChime(
      outcome.gateResult === "green"
        ? "success"
        : outcome.gateResult === "amber"
        ? "warning"
        : "error"
    );
    setScanResult(outcome);
    setCameraOpen(false);
  };

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Loading your Member App...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 text-center">
        <div className="gp-card w-full space-y-4 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)] text-[var(--accent-ink)]">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <h1 className="font-display text-xl font-extrabold">
            Sign in with WhatsApp OTP
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Verify your 10-digit WhatsApp number once to access your Member Pass,
            Wall QR check-in, and UPI receipts.
          </p>
          <Link
            href="/login"
            className="gp-btn-lime inline-flex w-full items-center justify-center py-3 text-sm"
          >
            Go to WhatsApp Login
          </Link>
        </div>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-5 text-center text-sm text-[var(--text-muted)]">
        Finishing your one-time member profile setup...
      </div>
    );
  }

  const memberPayments = payments.filter((p) => p.memberId === member.id);
  const memberAttendance = attendance.filter((a) => a.memberId === member.id);
  const checkedInToday = todayIso
    ? memberAttendance.find((a) => a.date === todayIso)
    : undefined;

  const statusTone =
    member.status === "active"
      ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-300"
      : member.status === "due_soon"
      ? "border-amber-400/40 bg-amber-500/12 text-amber-300"
      : "border-rose-500/40 bg-rose-500/12 text-rose-300";

  const ownerWaDigits = (gym.ownerPhone || "").replace(/\D/g, "").slice(-10);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24">
      {/* Member App Top Bar — Distinct from Owner Dashboard */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-lime)] text-[var(--accent-ink)]">
              <Zap className="h-4 w-4 fill-current" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold leading-tight">
                {gym.name}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                Member App · {member.fullName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user.role !== "member" && (
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-lime)]/40 bg-[var(--accent-lime)]/10 px-2.5 py-1.5 text-[11px] font-bold text-[var(--accent-lime)]"
              >
                <ArrowLeft className="h-3 w-3" />
                Owner View
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--accent-lime)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-5">
        {/* Status Summary Pill */}
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${statusTone}`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              Membership Status
            </p>
            <p className="font-display text-base font-extrabold uppercase">
              {member.status.replace("_", " ")} · {member.planName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] opacity-80">Due Date</p>
            <p className="tabular-nums text-xs font-extrabold">{member.dueDate}</p>
          </div>
        </div>

        {/* TAB 1: CHECK-IN (Permanent Wall QR) */}
        {tab === "checkin" && (
          <div className="space-y-4">
            <div className="gp-card space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-lime)]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-lime)]">
                    Permanent Wall QR
                  </span>
                  <h1 className="mt-2 font-display text-xl font-extrabold">
                    Gym Entrance Check-In
                  </h1>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Point your phone camera at the sticker on the studio wall — no
                    OTP needed after first signup.
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-lime)]">
                  <QrCode className="h-6 w-6" />
                </div>
              </div>

              {checkedInToday && !scanResult && (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/12 p-3.5 text-emerald-300">
                  <UserCheck className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold uppercase">
                      Already Checked In Today
                    </p>
                    <p className="tabular-nums text-[11px] opacity-90">
                      Logged at{" "}
                      {new Date(checkedInToday.checkedInAt).toLocaleTimeString(
                        "en-IN",
                        { hour: "2-digit", minute: "2-digit" }
                      )}
                    </p>
                  </div>
                </div>
              )}

              {scanResult && (
                <div
                  className={`flex items-start gap-3 rounded-2xl border p-4 ${
                    scanResult.gateResult === "green"
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : scanResult.gateResult === "amber"
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                      : "border-rose-500/50 bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {scanResult.gateResult === "green" ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" />
                  ) : scanResult.gateResult === "amber" ? (
                    <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-6 w-6 shrink-0" />
                  )}
                  <div>
                    <p className="font-display text-sm font-extrabold uppercase">
                      {scanResult.gateResult === "green"
                        ? "GREEN · ENTRY ALLOWED"
                        : scanResult.gateResult === "amber"
                        ? "AMBER · FEE DUE SOON"
                        : "RED · ENTRY BLOCKED"}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold">
                      {scanResult.message}
                    </p>
                  </div>
                </div>
              )}

              {cameraOpen ? (
                <div className="space-y-3">
                  <QrScannerCamera
                    onScanSuccess={handleWallScan}
                    onClose={() => setCameraOpen(false)}
                  />
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleWallScan(getStudioWallQrPayload(gym.id))
                    }
                    className="gp-btn-lime flex min-h-[48px] items-center justify-center gap-2 text-xs font-extrabold"
                  >
                    <QrCode className="h-4 w-4" />
                    Scan Entrance Wall QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="gp-btn-ghost flex min-h-[48px] items-center justify-center gap-2 text-xs"
                  >
                    <Camera className="h-4 w-4" />
                    Open Phone Camera
                  </button>
                </div>
              )}
            </div>

            <div className="gp-card space-y-2.5 p-4 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--accent-lime)]" />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    Studio Hours:
                  </strong>{" "}
                  {gym.openingHours}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent-lime)]" />
                <span>{gym.address}</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MY PASS */}
        {tab === "pass" && (
          <div className="space-y-4">
            <div className="gp-card space-y-5 p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-lime)] font-display text-lg font-extrabold text-[var(--accent-ink)]">
                    {member.fullName
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-extrabold">
                      {member.fullName}
                    </h2>
                    <p className="tabular-nums text-xs text-[var(--text-muted)]">
                      +91 {member.phone} · {member.batch} Batch
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-bold">
                  Age {member.age}
                </span>
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center">
                <div className="rounded-2xl bg-white p-3">
                  {qrUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrUrl}
                      alt="Member Personal QR"
                      className="h-44 w-44"
                    />
                  ) : (
                    <div className="h-44 w-44" />
                  )}
                </div>
                <p className="tabular-nums mt-3 font-mono text-xs font-bold text-[var(--accent-lime)]">
                  {member.qrToken}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Show this personal QR if front-desk scans you manually.
                </p>
              </div>

              {ownerWaDigits && (
                <a
                  href={`https://wa.me/91${ownerWaDigits}?text=${encodeURIComponent(
                    `Hi ${gym.ownerName}, I am ${member.fullName} (+91 ${member.phone}) from ${gym.name}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="gp-btn-ghost flex w-full items-center justify-center gap-2 py-2.5 text-xs"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  Message {gym.name} on WhatsApp
                </a>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FEES & HISTORY */}
        {tab === "fees" && (
          <div className="space-y-4">
            <div className="gp-card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                    {member.planName} Plan
                  </p>
                  <p className="tabular-nums font-display text-3xl font-extrabold text-[var(--accent-lime)]">
                    ₹{member.feeAmount.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--text-muted)]">
                    Amount Pending
                  </p>
                  <p className="tabular-nums font-display text-xl font-extrabold text-amber-300">
                    ₹{member.amountPending.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined: <strong className="tabular-nums">{member.joinDate}</strong>
                </span>
                <span>
                  Due: <strong className="tabular-nums">{member.dueDate}</strong>
                </span>
              </div>

              <Link
                href={`/pay/${member.paymentToken}`}
                className="gp-btn-lime flex min-h-[46px] w-full items-center justify-center gap-2 text-xs font-extrabold"
              >
                <CreditCard className="h-4 w-4" />
                Pay Fees via UPI QR
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="gp-card space-y-3 p-5">
              <h2 className="font-display text-sm font-bold">
                Payment Receipts ({memberPayments.length})
              </h2>
              {memberPayments.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No fee payments recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {memberPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="tabular-nums font-bold">
                          ₹{p.amount.toLocaleString("en-IN")} · {p.mode}
                        </p>
                        <p className="tabular-nums text-[11px] text-[var(--text-muted)]">
                          {p.receiptNumber} ·{" "}
                          <span className="capitalize">
                            {p.status.replace("_", " ")}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadPaymentReceiptPdf(gym, member, p)}
                        className="gp-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px]"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="gp-card space-y-3 p-5">
              <h2 className="font-display text-sm font-bold">
                Recent Attendance ({memberAttendance.length})
              </h2>
              {memberAttendance.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No check-ins logged yet. Tap &ldquo;Scan Entrance Wall QR&rdquo; on the
                  Check-In tab when you arrive.
                </p>
              ) : (
                <div className="space-y-2">
                  {memberAttendance.slice(0, 8).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs"
                    >
                      <span className="tabular-nums font-semibold">{a.date}</span>
                      <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                        {new Date(a.checkedInAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · {a.method.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Member-Only Bottom Navigation */}
      <nav
        aria-label="Member App Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pb-2 pt-1.5 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-1">
          {[
            { id: "checkin" as const, label: "Check-In", icon: QrCode },
            { id: "pass" as const, label: "My Pass", icon: ShieldCheck },
            { id: "fees" as const, label: "Fees & History", icon: Receipt },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent-lime)]/12 text-[var(--accent-lime)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
