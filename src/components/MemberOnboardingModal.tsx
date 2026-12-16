"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, ShieldCheck, Zap } from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

export function MemberOnboardingModal({
  onComplete,
}: {
  onComplete?: () => void;
}) {
  const { gym, user, completeMemberOnboarding } = useGymPulse();

  const [fullName, setFullName] = useState(user?.name ?? "");
  const [age, setAge] = useState("25");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [batch, setBatch] = useState<"Morning" | "Evening" | "PT">("Morning");
  const [whatsappConsent, setWhatsappConsent] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name && !fullName) {
      setFullName(user.name);
    }
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
  }, [user?.name, user?.phone, fullName, phone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = completeMemberOnboarding({
      fullName,
      age: Number(age),
      phone: user?.phone || phone,
      batch,
      whatsappConsent,
    });
    if (!res.ok) {
      setError(res.error ?? "Unable to save your profile.");
      return;
    }
    onComplete?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="gp-card w-full max-w-md space-y-4 p-6 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-lime)] text-[var(--accent-ink)]">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-lime)]">
              One-Time Member Setup
            </p>
            <h2
              id="member-onboarding-title"
              className="font-display text-xl font-extrabold"
            >
              Welcome to {gym.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Verified WhatsApp:{" "}
            <strong className="tabular-nums font-bold">
              +91 {user?.phone || phone}
            </strong>
          </span>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Complete your profile once — from your next visit, simply open your
          Member App and scan the studio Wall QR for instant check-in.
        </p>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Riya Deshpande"
              className="gp-input w-full px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Age (14–85)
            </label>
            <input
              type="number"
              required
              min={14}
              max={85}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="tabular-nums gp-input w-full px-3 text-sm font-bold"
            />
          </div>
        </div>

        {!user?.phone && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              WhatsApp Number (10-digit Indian mobile)
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <span className="tabular-nums border-r border-[var(--border-subtle)] px-3 py-3 text-xs font-bold">
                +91
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9820144120"
                className="tabular-nums w-full bg-transparent px-3.5 py-3 text-sm outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
            Preferred Batch
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["Morning", "Evening", "PT"] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBatch(b)}
                className={`min-h-[42px] rounded-xl text-xs font-bold transition-all ${
                  batch === b
                    ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
          <input
            type="checkbox"
            checked={whatsappConsent}
            onChange={(e) => setWhatsappConsent(e.target.checked)}
            className="h-4 w-4 accent-[#C8FF00]"
          />
          <span className="flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
            Receive fee reminders, announcements &amp; receipts on WhatsApp
          </span>
        </label>

        {error && (
          <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="gp-btn-lime flex w-full items-center justify-center gap-2 py-3 text-sm"
        >
          <CheckCircle2 className="h-4 w-4" />
          Save Profile &amp; Open My Member App
        </button>
      </form>
    </div>
  );
}
