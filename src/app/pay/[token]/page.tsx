"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import {
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  QrCode,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

const UPI_APPS = ["GPay", "PhonePe", "Paytm", "BHIM"] as const;

export default function UpiPaymentPage() {
  const params = useParams<{ token: string }>();
  const { gym, members, submitUpiClaim } = useGymPulse();

  const member = members.find((m) => m.paymentToken === params.token);
  const fullDue = member
    ? member.amountPending > 0
      ? member.amountPending
      : member.feeAmount
    : 1500;

  const [isPartialMode, setIsPartialMode] = useState(false);
  const [amountInput, setAmountInput] = useState(String(fullDue));
  const [upiApp, setUpiApp] = useState<(typeof UPI_APPS)[number]>("GPay");
  const [utr, setUtr] = useState("");
  const [upiQrUrl, setUpiQrUrl] = useState("");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAmountInput(String(fullDue));
  }, [fullDue]);

  const activeAmount = Math.max(1, Number(amountInput) || fullDue);
  const upiUri = `upi://pay?pa=${encodeURIComponent(
    gym.upiId
  )}&pn=${encodeURIComponent(gym.name)}&am=${activeAmount}&cu=INR&tn=${encodeURIComponent(
    `${member?.fullName ?? "Member"} Fee`
  )}`;

  useEffect(() => {
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      color: { dark: "#0E1116", light: "#FFFFFF" },
    })
      .then(setUpiQrUrl)
      .catch(() => {});
  }, [upiUri]);

  if (!member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-4">
        <div className="gp-card max-w-sm p-6 text-center">
          <p className="font-display text-lg font-bold">
            Payment link not found
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Ask your gym owner for a fresh WhatsApp payment link.
          </p>
          <Link href="/" className="gp-btn-lime mt-4 inline-flex px-5 py-2.5 text-xs">
            Go to GymPulse
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = submitUpiClaim({
      paymentToken: member.paymentToken,
      amount: activeAmount,
      upiApp,
      utr,
    });
    if (!res.ok || !res.payment) {
      setError(res.error ?? "Unable to submit payment.");
      return;
    }
    setSubmittedRef(res.payment.receiptNumber);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 text-[var(--text-primary)]">
      <div className="mx-auto max-w-md space-y-5">
        {/* Studio Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-lime)] text-[var(--accent-ink)]">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold">{gym.name}</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Direct Zero-Commission UPI
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-bold text-[var(--accent-lime)]">
            UPI ID: {gym.upiId}
          </span>
        </div>

        {submittedRef ? (
          <div className="gp-card space-y-4 p-7 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--accent-lime)]" />
            <h1 className="font-display text-2xl font-extrabold">
              Sent to Owner for Verification
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Thanks, <strong>{member.fullName}</strong>! Your ₹
              <span className="tabular-nums font-bold">
                {activeAmount.toLocaleString("en-IN")}
              </span>{" "}
              ({upiApp}) claim has been queued. Once{" "}
              <strong>{gym.ownerName}</strong> taps Confirm, your PDF receipt
              will arrive on WhatsApp.
            </p>
            <p className="tabular-nums rounded-xl bg-[var(--bg-elevated)] py-2 text-xs font-bold">
              Ref #: {submittedRef}
            </p>
            <Link
              href="/fees"
              className="gp-btn-ghost inline-flex w-full items-center justify-center py-3 text-xs"
            >
              View in Owner Verification Queue →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmitClaim} className="gp-card space-y-5 p-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Fee Payment for {member.fullName}
              </p>
              <p className="tabular-nums mt-1 font-display text-4xl font-extrabold text-[var(--accent-lime)]">
                ₹{activeAmount.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {member.planName} Plan · Due {member.dueDate}
              </p>
            </div>

            {/* Full vs Part Payment Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--bg-elevated)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPartialMode(false);
                  setAmountInput(String(fullDue));
                }}
                className={`min-h-[38px] rounded-xl text-xs font-bold ${
                  !isPartialMode
                    ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Full (₹{fullDue})
              </button>
              <button
                type="button"
                onClick={() => setIsPartialMode(true)}
                className={`min-h-[38px] rounded-xl text-xs font-bold ${
                  isPartialMode
                    ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Part Payment
              </button>
            </div>

            {isPartialMode && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Enter Part Payment Amount (₹)
                </label>
                <div className="relative">
                  <IndianRupee className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    type="number"
                    min={100}
                    max={fullDue}
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="tabular-nums gp-input w-full pl-9 pr-4 text-base font-extrabold"
                  />
                </div>
              </div>
            )}

            {/* Scannable UPI QR */}
            <div className="flex flex-col items-center rounded-2xl bg-white p-4">
              {upiQrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={upiQrUrl} alt="UPI QR" className="h-48 w-48" />
              ) : (
                <QrCode className="h-48 w-48 text-slate-900" />
              )}
              <a
                href={upiUri}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-slate-900 underline"
              >
                Open in UPI App
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* UPI App + Optional UTR */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                Which app did you pay with?
              </label>
              <div className="grid grid-cols-4 gap-2">
                {UPI_APPS.map((app) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setUpiApp(app)}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                      upiApp === app
                        ? "border-[var(--accent-lime)] bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {app}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="12-digit UTR / Ref # (optional)"
              className="tabular-nums gp-input w-full px-3.5 text-sm"
            />

            <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-lime)]" />
              <span>
                100% goes straight to {gym.upiId}. Gym owner verifies before
                marking paid.
              </span>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="gp-btn-lime w-full py-3.5 text-sm shadow-lg"
            >
              I have paid ₹{activeAmount.toLocaleString("en-IN")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
