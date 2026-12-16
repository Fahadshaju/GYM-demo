"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { AddMemberInput, useGymPulse } from "@/lib/gympulse-store";

interface ImportRow {
  fullName: string;
  phone: string;
  email: string;
  planName: string;
  amount: number;
  dueDate: string;
}

type TabType = "csv" | "manual";

function hasRowIssues(row: ImportRow): string[] {
  const issues: string[] = [];
  if (!row.fullName.trim()) issues.push("fullName");
  const digits = row.phone.replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(digits)) issues.push("phone");
  if (!Number.isFinite(Number(row.amount)) || Number(row.amount) <= 0) {
    issues.push("amount");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.dueDate)) issues.push("dueDate");
  return issues;
}

export function ImportMembersModal({ onClose }: { onClose: () => void }) {
  const { plans, bulkAddMembers, addMember } = useGymPulse();

  const [tab, setTab] = useState<TabType>("csv");
  const [reviewRows, setReviewRows] = useState<ImportRow[]>([]);
  const [previewLabel, setPreviewLabel] = useState<string | null>(null);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);

  // Manual Quick Entry state
  const [mName, setMName] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mPlanId, setMPlanId] = useState(plans[0]?.id ?? "");
  const [mDueDate, setMDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]
  );

  const handleDownloadTemplate = () => {
    const sample = [
      {
        FullName: "Manish Tiwari",
        Phone: "9820112233",
        Email: "manish.tiwari@gmail.com",
        Plan: "Monthly",
        Amount: 1500,
        DueDate: new Date(Date.now() + 25 * 86400000)
          .toISOString()
          .split("T")[0],
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Members");
    XLSX.writeFile(wb, "gympulse-import-template.xlsx");
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSummaryMsg(null);
    setPreviewLabel(file.name);
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
      defval: "",
    });
    const mapped: ImportRow[] = raw.map((r) => ({
      fullName: String(r.FullName ?? r.Name ?? r.fullName ?? "").trim(),
      phone: String(r.Phone ?? r.Mobile ?? r.phone ?? "").trim(),
      email: String(r.Email ?? r.email ?? "").trim(),
      planName: String(r.Plan ?? r.PlanType ?? r.planName ?? "Monthly").trim(),
      amount: Number(r.Amount ?? r.FeeAmount ?? r.amount ?? 1500),
      dueDate: String(r.DueDate ?? r.dueDate ?? "").trim(),
    }));
    setReviewRows(mapped);
  };

  const updateCell = (
    idx: number,
    field: keyof ImportRow,
    value: string | number
  ) => {
    setReviewRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const unresolvedCount = reviewRows.filter(
    (r) => hasRowIssues(r).length > 0
  ).length;

  const handleConfirmSave = () => {
    const inputs: AddMemberInput[] = reviewRows.map((r) => ({
      fullName: r.fullName,
      phone: r.phone,
      email: r.email || undefined,
      planName: r.planName,
      feeAmount: Number(r.amount) || 1500,
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(r.dueDate) ? r.dueDate : undefined,
      whatsappConsent: true,
    }));
    const res = bulkAddMembers(inputs);
    setSummaryMsg(`Imported ${res.added} member(s) cleanly.`);
    setReviewRows([]);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addMember({
      fullName: mName,
      phone: mPhone,
      email: mEmail || undefined,
      planId: mPlanId,
      dueDate: mDueDate,
      whatsappConsent: true,
    });
    if (res.ok) {
      setSummaryMsg(`Added ${res.member?.fullName}!`);
      setMName("");
      setMPhone("");
      setMEmail("");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="gp-card max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold">
              Import Members
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Upload CSV / Excel spreadsheet or add a member manually
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-elevated)] p-1.5">
          {[
            { id: "csv" as TabType, label: "CSV / Excel Upload", icon: FileSpreadsheet },
            { id: "manual" as TabType, label: "Manual Entry", icon: UserPlus },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setSummaryMsg(null);
                }}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-all ${
                  tab === t.id
                    ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "csv" && (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
            <FileSpreadsheet className="mx-auto mb-2 h-8 w-8 text-[var(--accent-lime)]" />
            <p className="text-sm font-semibold">
              Upload CSV / Excel (FullName, Phone, Email, Plan, Amount, DueDate)
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <label className="gp-btn-lime inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-xs">
                <Upload className="h-4 w-4" />
                Choose .csv or .xlsx File
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => void handleCsvUpload(e)}
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-xs"
              >
                <Download className="h-4 w-4" />
                Download Template
              </button>
            </div>
          </div>
        )}

        {tab === "manual" && (
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                placeholder="Member Full Name"
                className="gp-input px-3.5 text-sm"
              />
              <input
                type="tel"
                required
                value={mPhone}
                onChange={(e) => setMPhone(e.target.value)}
                placeholder="10-digit Mobile"
                className="tabular-nums gp-input px-3.5 text-sm"
              />
              <input
                type="email"
                value={mEmail}
                onChange={(e) => setMEmail(e.target.value)}
                placeholder="Google Email (optional)"
                className="gp-input px-3.5 text-sm"
              />
              <select
                value={mPlanId}
                onChange={(e) => setMPlanId(e.target.value)}
                className="gp-input px-3.5 text-sm font-semibold"
              >
                {plans
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.price})
                    </option>
                  ))}
              </select>
              <input
                type="date"
                required
                value={mDueDate}
                onChange={(e) => setMDueDate(e.target.value)}
                className="tabular-nums gp-input px-3.5 text-sm sm:col-span-2"
              />
            </div>
            <button type="submit" className="gp-btn-lime px-6 py-2.5 text-xs">
              Save Member
            </button>
          </form>
        )}

        {reviewRows.length > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">
                Review Spreadsheet Rows ({previewLabel})
              </p>
              {unresolvedCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {unresolvedCount} row(s) flagged
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-3 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Phone</th>
                    <th className="px-3 py-2.5">Plan</th>
                    <th className="px-3 py-2.5">Amount (₹)</th>
                    <th className="px-3 py-2.5">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {reviewRows.map((row, idx) => {
                    const issues = hasRowIssues(row);
                    const cellClass = (field: string) =>
                      `w-full rounded-lg border px-2 py-1.5 text-xs outline-none ${
                        issues.includes(field)
                          ? "border-amber-400 bg-amber-500/15 text-amber-200"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                      }`;
                    return (
                      <tr key={idx}>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.fullName}
                            onChange={(e) =>
                              updateCell(idx, "fullName", e.target.value)
                            }
                            className={cellClass("fullName")}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={row.phone}
                            onChange={(e) =>
                              updateCell(idx, "phone", e.target.value)
                            }
                            className={`tabular-nums ${cellClass("phone")}`}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            value={row.planName}
                            onChange={(e) =>
                              updateCell(idx, "planName", e.target.value)
                            }
                            className={cellClass("planName")}
                          >
                            {plans.map((p) => (
                              <option key={p.id} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            value={row.amount}
                            onChange={(e) =>
                              updateCell(idx, "amount", Number(e.target.value))
                            }
                            className={`tabular-nums ${cellClass("amount")}`}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="date"
                            value={row.dueDate}
                            onChange={(e) =>
                              updateCell(idx, "dueDate", e.target.value)
                            }
                            className={`tabular-nums ${cellClass("dueDate")}`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewRows([])}
                className="gp-btn-ghost px-4 py-2 text-xs"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                className="gp-btn-lime inline-flex items-center gap-2 px-5 py-2.5 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm &amp; Save {reviewRows.length} Members
              </button>
            </div>
          </div>
        )}

        {summaryMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--accent-lime)]/15 px-4 py-3 text-xs font-bold text-[var(--accent-lime)]">
            <CheckCircle2 className="h-4 w-4" />
            {summaryMsg}
          </div>
        )}
      </div>
    </div>
  );
}
