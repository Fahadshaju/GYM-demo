"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  Activity,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Moon,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  UserPlus,
  Users,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";
import { downloadAttendanceRegisterPdf } from "@/lib/pdf-generator";
import { ApiConnectionDetail, StaffPermissions, UserRole } from "@/types/gympulse";

const PERM_LABELS: { key: keyof StaffPermissions; label: string }[] = [
  { key: "scanAttendance", label: "Scan QR" },
  { key: "collectCash", label: "Collect Cash" },
  { key: "viewRevenue", label: "View Revenue" },
  { key: "manageMembers", label: "Manage Members" },
  { key: "editPlans", label: "Edit Plans" },
];

export default function MoreAdminPage() {
  const router = useRouter();
  const {
    gym,
    apiStatus,
    members,
    payments,
    attendance,
    staff,
    user,
    theme,
    toggleTheme,
    switchRole,
    updateGymProfile,
    testAllApiConnections,
    runDailyDuesCron,
    addStaffMember,
    updateStaffPermissions,
    toggleStaffActive,
    resetDemoData,
  } = useGymPulse();

  const [gymName, setGymName] = useState(gym.name);
  const [ownerPhone, setOwnerPhone] = useState(gym.ownerPhone);
  const [upiId, setUpiId] = useState(gym.upiId);
  const [hours, setHours] = useState(gym.openingHours);
  const [savedMsg, setSavedMsg] = useState(false);
  const [cronNotice, setCronNotice] = useState<string | null>(null);
  const [testingApis, setTestingApis] = useState(false);
  const [apiDetails, setApiDetails] = useState<
    Record<string, ApiConnectionDetail> | null
  >(null);
  const [webhookOrigin, setWebhookOrigin] = useState("");
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [staffName, setStaffName] = useState("");
  const [staffPhone, setStaffPhone] = useState("");

  useEffect(() => {
    setWebhookOrigin(window.location.origin);
  }, []);

  const handleSaveGym = (e: React.FormEvent) => {
    e.preventDefault();
    updateGymProfile({
      name: gymName,
      ownerPhone:
        ownerPhone.replace(/\D/g, "").slice(-10) || gym.ownerPhone,
      upiId,
      openingHours: hours,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const handleTestApis = async () => {
    setTestingApis(true);
    try {
      const res = await testAllApiConnections();
      if (res?.results) {
        setApiDetails(res.results);
      }
    } finally {
      setTestingApis(false);
    }
  };

  const handleExportAllExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(members),
      "Members"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(payments),
      "Payments"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(attendance),
      "Attendance"
    );
    XLSX.writeFile(wb, "gympulse-full-export.xlsx");
  };

  const handleRunCron = async () => {
    const res = await runDailyDuesCron();
    setCronNotice(
      `Daily Dues Cron completed: ${res.remindersDispatched} reminder(s) dispatched (${
        res.simulated ? "Simulation" : "Live Meta API"
      }).`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Admin, Staff &amp; API Integrations
          </h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">
            Connected APIs, staff permissions, data export &amp; studio settings
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="gp-btn-ghost inline-flex items-center gap-2 self-start px-4 py-2 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>

      {/* Connected APIs & Integrations */}
      <section className="gp-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[var(--accent-lime)]" />
            <div>
              <h2 className="font-display text-base font-bold">
                Connected APIs &amp; Endpoints
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Add keys in <code>.env.local</code> to switch from Simulation to
                Live production
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={testingApis}
              onClick={() => void handleTestApis()}
              className="gp-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${testingApis ? "animate-spin" : ""}`}
              />
              {testingApis ? "Testing APIs..." : "Test Live API Connections"}
            </button>
            <button
              type="button"
              onClick={() => void handleRunCron()}
              className="gp-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              Run Daily Dues Cron
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              key: "supabase",
              label: "Supabase Auth & DB",
              state: apiStatus.supabase,
              hint: "WhatsApp OTP + Postgres RLS",
              envKeys:
                "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY",
            },
            {
              key: "metaWhatsApp",
              label: "Meta WhatsApp Cloud API",
              state: apiStatus.metaWhatsApp,
              hint: "/api/auth/send-otp, /whatsapp/*",
              envKeys: "META_PHONE_NUMBER_ID, META_ACCESS_TOKEN",
            },
            {
              key: "whatsappWebhook",
              label: "WhatsApp Webhook",
              state: apiStatus.whatsappWebhook,
              hint: "/api/whatsapp/webhook",
              envKeys: "META_WEBHOOK_VERIFY_TOKEN",
            },
            {
              key: "googleSheets",
              label: "Google Sheets Sync",
              state: apiStatus.googleSheets,
              hint: "/api/sheets/sync",
              envKeys:
                "GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, GOOGLE_SHEETS_SPREADSHEET_ID",
            },
          ].map((svc) => {
            const detail = apiDetails?.[svc.key];
            return (
              <div
                key={svc.label}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{svc.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      svc.state === "connected"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : svc.state === "error"
                        ? "bg-rose-500/15 text-rose-400"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {svc.state}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {detail?.message || svc.hint}
                </p>
                <p className="truncate font-mono text-[10px] text-[var(--text-muted)] opacity-80">
                  {svc.envKeys}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-bold text-[var(--text-primary)]">
              Webhook Callback URL:{" "}
            </span>
            <code className="text-[11px] text-[var(--accent-lime)]">
              {webhookOrigin ? `${webhookOrigin}/api/whatsapp/webhook` : "/api/whatsapp/webhook"}
            </code>
          </div>
          <button
            type="button"
            onClick={() => {
              const full = webhookOrigin
                ? `${webhookOrigin}/api/whatsapp/webhook`
                : "/api/whatsapp/webhook";
              void navigator.clipboard?.writeText(full);
              setCopiedWebhook(true);
              setTimeout(() => setCopiedWebhook(false), 2000);
            }}
            className="gp-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]"
          >
            <Copy className="h-3 w-3" />
            {copiedWebhook ? "Copied!" : "Copy Webhook URL"}
          </button>
        </div>

        {cronNotice && (
          <p className="rounded-xl bg-[var(--accent-lime)]/10 px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-lime)]">
            {cronNotice}
          </p>
        )}
      </section>

      {/* Role Switcher + Theme + Data Export */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="gp-card space-y-4 p-5">
          <h2 className="font-display text-base font-bold">
            Active Role &amp; Theme
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {(["owner", "staff", "member"] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  switchRole(r);
                  if (r === "member") {
                    router.push("/member");
                  }
                }}
                className={`min-h-[42px] rounded-xl text-xs font-bold capitalize ${
                  user?.role === r
                    ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="gp-btn-ghost flex w-full items-center justify-between px-4 text-xs"
          >
            <span className="flex items-center gap-2">
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--accent-lime)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
              Switch to {theme === "dark" ? "Light Mode" : "Dark Charcoal"}
            </span>
            <span className="uppercase text-[var(--text-muted)]">{theme}</span>
          </button>
        </section>

        <section className="gp-card space-y-4 p-5">
          <h2 className="font-display text-base font-bold">
            Reports &amp; Data Export
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Download complete isolated gym records (Members, Payments,
            Attendance) anytime.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportAllExcel}
              className="gp-btn-lime inline-flex flex-1 items-center justify-center gap-2 px-4 text-xs"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export All (.xlsx)
            </button>
            <button
              type="button"
              onClick={() =>
                void downloadAttendanceRegisterPdf(
                  gym,
                  members,
                  attendance,
                  "Monthly Report"
                )
              }
              className="gp-btn-ghost inline-flex flex-1 items-center justify-center gap-2 px-4 text-xs"
            >
              <Download className="h-4 w-4" />
              Attendance PDF
            </button>
          </div>
        </section>
      </div>

      {/* Staff Permissions */}
      <section className="gp-card space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[var(--accent-lime)]" />
          <h2 className="font-display text-base font-bold">
            Front-Desk Staff &amp; Permissions
          </h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!staffName.trim() || !staffPhone.trim()) return;
            addStaffMember({ name: staffName, phone: staffPhone });
            setStaffName("");
            setStaffPhone("");
          }}
          className="grid gap-2 sm:grid-cols-3"
        >
          <input
            type="text"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            placeholder="Staff Name"
            className="gp-input px-3.5 text-xs"
          />
          <input
            type="tel"
            value={staffPhone}
            onChange={(e) => setStaffPhone(e.target.value)}
            placeholder="10-digit Phone"
            className="tabular-nums gp-input px-3.5 text-xs"
          />
          <button
            type="submit"
            className="gp-btn-ghost inline-flex items-center justify-center gap-1.5 px-4 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
            Add Staff
          </button>
        </form>

        <div className="space-y-3">
          {staff.map((st) => (
            <div
              key={st.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[var(--accent-lime)]" />
                  <span className="text-sm font-bold">{st.name}</span>
                  <span className="tabular-nums text-xs text-[var(--text-muted)]">
                    +91 {st.phone}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleStaffActive(st.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    st.active
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-slate-500/20 text-slate-400"
                  }`}
                >
                  {st.active ? "Active" : "Disabled"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {PERM_LABELS.map(({ key, label }) => {
                  const enabled = st.permissions[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        updateStaffPermissions(st.id, { [key]: !enabled })
                      }
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-bold ${
                        enabled
                          ? "border-[var(--accent-lime)] bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
                      }`}
                    >
                      {enabled ? "✓ " : ""}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Gym Details Quick Edit */}
      <form onSubmit={handleSaveGym} className="gp-card space-y-3 p-5">
        <h2 className="font-display text-base font-bold">
          Studio Details, Owner WhatsApp &amp; UPI ID
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={gymName}
            onChange={(e) => setGymName(e.target.value)}
            className="gp-input px-3.5 text-sm"
            placeholder="Gym Name"
          />
          <input
            type="tel"
            value={ownerPhone}
            onChange={(e) => setOwnerPhone(e.target.value)}
            className="tabular-nums gp-input px-3.5 text-sm font-semibold"
            placeholder="Owner WhatsApp (10-digit)"
          />
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="gp-input px-3.5 text-sm font-semibold"
            placeholder="UPI ID"
          />
          <input
            type="text"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="gp-input px-3.5 text-sm"
            placeholder="Opening Hours"
          />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="gp-btn-lime px-5 py-2 text-xs">
            Save Studio Info
          </button>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Saved!
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
