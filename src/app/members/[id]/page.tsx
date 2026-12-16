"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  IndianRupee,
  MessageSquare,
  QrCode,
  Send,
} from "lucide-react";
import { statusBadgeClass } from "@/lib/gympulse-seed";
import { useGymPulse } from "@/lib/gympulse-store";
import { downloadPaymentReceiptPdf } from "@/lib/pdf-generator";
import { MemberStatus, PaymentMode } from "@/types/gympulse";

export default function MemberProfilePage() {
  const params = useParams<{ id: string }>();
  const {
    gym,
    members,
    payments,
    attendance,
    updateMember,
    recordDirectPayment,
    sendWhatsAppReminder,
  } = useGymPulse();

  const member = members.find((m) => m.id === params.id);
  const [qrUrl, setQrUrl] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<PaymentMode>("Cash");

  useEffect(() => {
    if (!member) return;
    setPayAmount(
      String(member.amountPending > 0 ? member.amountPending : member.feeAmount)
    );
    QRCode.toDataURL(member.qrToken, {
      width: 240,
      margin: 1,
      color: { dark: "#0E1116", light: "#FFFFFF" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [member]);

  if (!member) {
    return (
      <div className="gp-card p-6">
        <p className="font-display text-lg font-bold">Member not found</p>
        <Link href="/members" className="mt-2 inline-block text-xs underline">
          Back to Members
        </Link>
      </div>
    );
  }

  const memberPayments = payments.filter((p) => p.memberId === member.id);
  const memberAttendance = attendance.filter((a) => a.memberId === member.id);

  const handleQuickPay = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordDirectPayment({
      memberId: member.id,
      amount: Number(payAmount),
      mode: payMode,
    });
    if (res.ok && res.payment) {
      setNotice(
        `Recorded ₹${res.payment.amount} (${res.payment.mode}) · Receipt ${res.payment.receiptNumber}`
      );
    }
  };

  const handleReminder = async () => {
    const res = await sendWhatsAppReminder(member.id, "on_due", "en");
    setNotice(
      res.ok
        ? `WhatsApp reminder sent to +91 ${member.phone} (${
            res.simulated ? "Simulated" : "Live"
          }).`
        : res.error ?? "Unable to send reminder."
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/members"
          className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          All Members
        </Link>

        <Link
          href={`/pay/${member.paymentToken}`}
          target="_blank"
          className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
          Open UPI Pay Link
        </Link>
      </div>

      <section className="gp-card flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--bg-elevated)] font-display text-lg font-extrabold text-[var(--accent-lime)]">
            {member.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.photoUrl}
                alt={member.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              member.fullName
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-extrabold">
                {member.fullName}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusBadgeClass(
                  member.status
                )}`}
              >
                {member.status.replace("_", " ")}
              </span>
            </div>
            <p className="tabular-nums mt-1 text-xs text-[var(--text-muted)]">
              +91 {member.phone} · {member.email} · Age {member.age}
            </p>
            <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
              {member.planName} (₹{member.feeAmount}) · {member.batch} · Joined{" "}
              {member.joinDate} · Due {member.dueDate}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-1.5">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt={member.qrToken} className="h-20 w-20" />
          ) : (
            <QrCode className="h-20 w-20 text-slate-800" />
          )}
        </div>
      </section>

      {notice && (
        <div className="rounded-2xl border border-[var(--accent-lime)]/40 bg-[var(--accent-lime)]/10 px-4 py-3 text-xs font-semibold text-[var(--accent-lime)]">
          {notice}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="gp-card space-y-3 p-5">
          <h2 className="font-display text-sm font-bold">
            Status &amp; WhatsApp Consent
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={member.status}
              onChange={(e) =>
                updateMember(member.id, {
                  status: e.target.value as MemberStatus,
                })
              }
              className="gp-input px-3 text-xs font-bold capitalize"
            >
              <option value="active">Active</option>
              <option value="due_soon">Due Soon</option>
              <option value="overdue">Overdue</option>
              <option value="paused">Paused</option>
              <option value="expired">Expired</option>
            </select>

            <button
              type="button"
              onClick={() => void handleReminder()}
              className="gp-btn-ghost inline-flex items-center justify-center gap-1.5 px-3 text-xs"
            >
              <Send className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
              Send WA Reminder
            </button>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              WhatsApp Consent Opt-In
            </span>
            <input
              type="checkbox"
              checked={member.whatsappConsent}
              onChange={(e) =>
                updateMember(member.id, { whatsappConsent: e.target.checked })
              }
              className="h-4 w-4 accent-[#C8FF00]"
            />
          </label>
        </section>

        <section className="gp-card space-y-3 p-5">
          <h2 className="font-display text-sm font-bold">
            Record Cash / Part Payment
          </h2>
          <form onSubmit={handleQuickPay} className="flex flex-wrap gap-2">
            <input
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="tabular-nums gp-input w-28 px-3 text-sm font-bold"
            />
            <select
              value={payMode}
              onChange={(e) => setPayMode(e.target.value as PaymentMode)}
              className="gp-input px-3 text-xs font-bold"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
            <button type="submit" className="gp-btn-lime flex-1 px-4 text-xs">
              Mark Paid
            </button>
          </form>
          <p className="tabular-nums text-xs text-[var(--text-muted)]">
            Pending balance: ₹{member.amountPending.toLocaleString("en-IN")}
          </p>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="gp-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
            <IndianRupee className="h-4 w-4 text-[var(--accent-lime)]" />
            <h2 className="font-display text-sm font-bold">
              Payment History ({memberPayments.length})
            </h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {memberPayments.length === 0 ? (
              <p className="px-5 py-4 text-xs text-[var(--text-muted)]">
                No payments recorded yet.
              </p>
            ) : (
              memberPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-5 py-3 text-xs"
                >
                  <div>
                    <p className="tabular-nums font-bold">
                      ₹{p.amount.toLocaleString("en-IN")} · {p.mode}
                      {p.isPartial ? " (Partial)" : ""}
                    </p>
                    <p className="tabular-nums text-[var(--text-muted)]">
                      {p.receiptNumber} · {p.status.replace("_", " ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadPaymentReceiptPdf(gym, member, p)
                    }
                    className="gp-btn-ghost inline-flex items-center gap-1 px-3 py-1.5 text-[11px]"
                  >
                    <Download className="h-3 w-3" />
                    PDF
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="gp-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
            <Calendar className="h-4 w-4 text-[var(--accent-lime)]" />
            <h2 className="font-display text-sm font-bold">
              Attendance History ({memberAttendance.length})
            </h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {memberAttendance.length === 0 ? (
              <p className="px-5 py-4 text-xs text-[var(--text-muted)]">
                No check-ins recorded yet.
              </p>
            ) : (
              memberAttendance.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between px-5 py-3 text-xs"
                >
                  <div>
                    <p className="tabular-nums font-bold">{a.date}</p>
                    <p className="text-[var(--text-muted)]">
                      {a.method.replace("_", " ")}
                      {a.correctionReason ? ` · ${a.correctionReason}` : ""}
                    </p>
                  </div>
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {new Date(a.checkedInAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
