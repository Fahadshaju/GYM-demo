"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  IndianRupee,
  Megaphone,
  MessageSquare,
  QrCode,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

export default function HomeDashboardPage() {
  const {
    gym,
    user,
    members,
    attendance,
    payments,
    whatsappMessages,
    verifyPaymentClaim,
    rejectPaymentClaim,
  } = useGymPulse();

  const todayStr = new Date().toISOString().split("T")[0];

  const todayCheckIns = useMemo(
    () => attendance.filter((a) => a.date === todayStr).length,
    [attendance, todayStr]
  );

  const moneyCollected = useMemo(() => {
    const now = new Date();
    return payments
      .filter((p) => {
        if (p.status !== "verified") return false;
        const d = new Date(p.paidAt);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth()
        );
      })
      .reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const amountPending = useMemo(
    () => members.reduce((sum, m) => sum + m.amountPending, 0),
    [members]
  );

  const renewalsThisWeek = useMemo(() => {
    const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
    const weekMs = todayMs + 7 * 86400000;
    return members.filter((m) => {
      const dueMs = new Date(`${m.dueDate}T00:00:00`).getTime();
      return dueMs >= todayMs && dueMs <= weekMs;
    });
  }, [members, todayStr]);

  const pendingClaims = payments.filter(
    (p) => p.status === "pending_verification"
  );
  const unreadWa = whatsappMessages.filter((m) => m.status === "unread");
  const overdueMembers = members.filter((m) => m.status === "overdue");

  const collectionPct = Math.min(
    100,
    Math.round(
      (moneyCollected / Math.max(1, moneyCollected + amountPending)) * 100
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-lime)]">
            {gym.name}
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Hey {user?.name?.split(" ")[0] ?? gym.ownerName.split(" ")[0]} 👋
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/scan"
            className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <QrCode className="h-4 w-4 text-[var(--accent-lime)]" />
            Wall QR
          </Link>
          <Link
            href="/fees"
            className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <Megaphone className="h-4 w-4 text-[var(--accent-lime)]" />
            Message All
          </Link>
          <Link
            href="/members"
            className="gp-btn-lime inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </Link>
        </div>
      </div>

      {/* Hero Money Collected Card + 3 Bold KPI Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-3xl border border-[#C8FF00]/30 bg-gradient-to-br from-[#1B2613] via-[#151921] to-[#151921] p-6 text-white lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Money Collected This Month
            </span>
            <span className="tabular-nums rounded-full bg-[#C8FF00]/15 px-3 py-1 text-xs font-extrabold text-[#C8FF00]">
              {collectionPct}% collected
            </span>
          </div>

          <p className="tabular-nums mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            ₹{moneyCollected.toLocaleString("en-IN")}
          </p>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#C8FF00]"
              style={{ width: `${collectionPct}%` }}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/fees"
              className="gp-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              Fees &amp; WhatsApp
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10"
            >
              WhatsApp Login
            </Link>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          <Link
            href="/scan"
            className="gp-card flex flex-col justify-between p-5 transition-opacity hover:opacity-90"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Today&apos;s Check-Ins</span>
              <QrCode className="h-4 w-4 text-[var(--accent-lime)]" />
            </div>
            <p className="tabular-nums mt-3 font-display text-4xl font-extrabold">
              {todayCheckIns}
            </p>
            <p className="mt-2 text-xs font-semibold text-[var(--accent-lime)]">
              Wall QR Register →
            </p>
          </Link>

          <Link
            href="/fees"
            className="gp-card flex flex-col justify-between p-5 transition-opacity hover:opacity-90"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Amount Pending</span>
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            </div>
            <p className="tabular-nums mt-3 font-display text-4xl font-extrabold text-amber-400">
              ₹{amountPending.toLocaleString("en-IN")}
            </p>
            <p className="tabular-nums mt-2 text-xs text-[var(--text-muted)]">
              {overdueMembers.length} overdue members
            </p>
          </Link>

          <Link
            href="/members"
            className="gp-card flex flex-col justify-between p-5 transition-opacity hover:opacity-90"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Renewals This Week</span>
              <CalendarClock className="h-4 w-4 text-[var(--accent-lime)]" />
            </div>
            <p className="tabular-nums mt-3 font-display text-4xl font-extrabold">
              {renewalsThisWeek.length}
            </p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Due within next 7 days
            </p>
          </Link>
        </div>
      </div>

      {/* Action Queues: Waiting for UPI Confirmation + Unread WhatsApp Replies & Overdue */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="gp-card overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold">
                Waiting for Your Confirmation
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Members who clicked &ldquo;I have paid&rdquo; on your UPI QR
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-400">
              {pendingClaims.length} pending
            </span>
          </div>

          {pendingClaims.length === 0 ? (
            <p className="px-5 py-6 text-xs text-[var(--text-muted)]">
              No pending UPI claims right now.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {pendingClaims.map((claim) => (
                <div
                  key={claim.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {claim.memberName}{" "}
                      <span className="tabular-nums text-[var(--accent-lime)]">
                        · ₹{claim.amount.toLocaleString("en-IN")}
                      </span>
                    </p>
                    <p className="tabular-nums text-xs text-[var(--text-muted)]">
                      {claim.upiApp ?? "UPI"} · UTR {claim.utr}
                      {claim.isPartial ? " · Part Payment" : ""}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => rejectPaymentClaim(claim.id)}
                      className="gp-btn-ghost inline-flex items-center gap-1 px-3 py-1.5 text-xs text-rose-400"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => verifyPaymentClaim(claim.id)}
                      className="gp-btn-lime inline-flex items-center gap-1 px-4 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4 lg:col-span-5">
          <Link
            href="/fees"
            className="gp-card flex items-center justify-between p-5 transition-opacity hover:opacity-90"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold">
                  WhatsApp Replies &amp; Broadcasts
                </p>
                <p className="tabular-nums text-xs text-[var(--text-muted)]">
                  {unreadWa.length} unread member message(s) in Fees &amp; UPI
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
          </Link>

          <section className="gp-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold">
                Overdue Members
              </h2>
              <Link
                href="/members"
                className="text-xs font-bold text-[var(--accent-lime)]"
              >
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {overdueMembers.slice(0, 4).map((m) => (
                <Link
                  key={m.id}
                  href={`/members/${m.id}`}
                  className="flex items-center justify-between px-5 py-3 text-xs hover:bg-[var(--bg-elevated)]"
                >
                  <div>
                    <p className="font-bold">{m.fullName}</p>
                    <p className="tabular-nums text-[var(--text-muted)]">
                      Due {m.dueDate}
                    </p>
                  </div>
                  <span className="tabular-nums font-extrabold text-rose-400">
                    ₹{m.amountPending.toLocaleString("en-IN")}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
