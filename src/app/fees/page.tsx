"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  IndianRupee,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";
import { downloadPaymentReceiptPdf } from "@/lib/pdf-generator";
import {
  BroadcastAudience,
  PaymentMode,
  ReminderLanguage,
  ReminderTiming,
} from "@/types/gympulse";

type FeesTab = "verify" | "whatsapp" | "reminders" | "receipts";

export default function FeesAndWhatsAppPage() {
  const {
    gym,
    members,
    plans,
    payments,
    templates,
    whatsappMessages,
    broadcasts,
    verifyPaymentClaim,
    rejectPaymentClaim,
    recordDirectPayment,
    addPlan,
    updatePlan,
    updateReminderTemplate,
    sendWhatsAppReminder,
    replyToWhatsAppMessage,
    receiveSimulatedWhatsAppMessage,
    sendBroadcastToAll,
  } = useGymPulse();

  const [tab, setTab] = useState<FeesTab>("verify");
  const [notice, setNotice] = useState<string | null>(null);

  // Cash / Part Payment Modal
  const [showDirectModal, setShowDirectModal] = useState(false);
  const [dirMemberId, setDirMemberId] = useState(members[0]?.id ?? "");
  const [dirPlanId, setDirPlanId] = useState(plans[0]?.id ?? "");
  const [dirAmount, setDirAmount] = useState(String(plans[0]?.price ?? 1500));
  const [dirMode, setDirMode] = useState<PaymentMode>("Cash");

  // Create Custom Plan
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState("");
  const [newPlanDays, setNewPlanDays] = useState("");

  // Multilingual Reminder Templates
  const [tplTiming, setTplTiming] = useState<ReminderTiming>("before_3d");
  const [tplLang, setTplLang] = useState<ReminderLanguage>("en");

  // WhatsApp Message to All (Broadcast)
  const [bcTitle, setBcTitle] = useState("Studio Update");
  const [bcAudience, setBcAudience] = useState<BroadcastAudience>("all");
  const [bcMessage, setBcMessage] = useState(
    "Namaste! Tomorrow morning 6:00 AM & 7:00 AM batches will run as scheduled. Bring your water bottle & towel."
  );
  const [bcSending, setBcSending] = useState(false);

  // WhatsApp Replies Inbox
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [simMemberId, setSimMemberId] = useState(members[0]?.id ?? "");
  const [simBody, setSimBody] = useState("");

  const pendingClaims = useMemo(
    () => payments.filter((p) => p.status === "pending_verification"),
    [payments]
  );
  const verifiedPayments = useMemo(
    () => payments.filter((p) => p.status === "verified"),
    [payments]
  );
  const unreadMessages = useMemo(
    () => whatsappMessages.filter((m) => m.status === "unread"),
    [whatsappMessages]
  );

  const usedUtrs = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of verifiedPayments) {
      if (p.utr) map.set(p.utr, (map.get(p.utr) ?? 0) + 1);
    }
    return map;
  }, [verifiedPayments]);

  const broadcastRecipientsCount = useMemo(() => {
    return members.filter((m) => {
      if (!m.whatsappConsent) return false;
      if (bcAudience === "all") return true;
      if (bcAudience === "active") return m.status === "active";
      if (bcAudience === "overdue_due") {
        return m.status === "overdue" || m.status === "due_soon";
      }
      return m.batch === bcAudience;
    }).length;
  }, [members, bcAudience]);

  const currentTemplate = templates.find(
    (t) => t.timing === tplTiming && t.language === tplLang
  );

  const handleConfirmClaim = (paymentId: string) => {
    const res = verifyPaymentClaim(paymentId);
    if (res.ok && res.payment) {
      setNotice(
        `Verified ₹${res.payment.amount.toLocaleString(
          "en-IN"
        )} from ${res.payment.memberName}. WhatsApp receipt dispatched!`
      );
    }
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordDirectPayment({
      memberId: dirMemberId,
      planId: dirPlanId,
      amount: Number(dirAmount),
      mode: dirMode,
    });
    if (res.ok && res.payment) {
      setShowDirectModal(false);
      setNotice(
        `Recorded ${res.payment.mode} payment ₹${res.payment.amount.toLocaleString(
          "en-IN"
        )} for ${res.payment.memberName} (${res.payment.receiptNumber}).`
      );
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcMessage.trim()) return;
    setBcSending(true);
    try {
      const res = await sendBroadcastToAll({
        title: bcTitle,
        message: bcMessage,
        audience: bcAudience,
      });
      setNotice(
        `Broadcast sent to ${res.broadcast.recipientCount} consented member(s) (${
          res.skippedOptOut
        } opted out skipped).`
      );
    } finally {
      setBcSending(false);
    }
  };

  const handleReplySubmit = async (messageId: string) => {
    const text = (replyDrafts[messageId] ?? "").trim();
    if (!text) return;
    await replyToWhatsAppMessage(messageId, text);
    setReplyDrafts((prev) => ({ ...prev, [messageId]: "" }));
    setNotice("WhatsApp reply sent to member.");
  };

  const handleBulkReminders = async () => {
    const targets = members.filter(
      (m) =>
        (m.status === "due_soon" || m.status === "overdue") &&
        m.whatsappConsent
    );
    await Promise.all(
      targets.map((m) => sendWhatsAppReminder(m.id, tplTiming, tplLang))
    );
    setNotice(
      `Dispatched ${targets.length} WhatsApp fee reminder(s) in ${
        tplLang === "en" ? "English" : tplLang === "hi" ? "Hindi" : "Tamil"
      }.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Fees, UPI &amp; WhatsApp Hub
          </h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">
            Verify UPI payments, message all members on WhatsApp, reply to
            member chats &amp; manage plans
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDirectModal(true)}
          className="gp-btn-lime inline-flex items-center gap-2 self-start px-5 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" />
          Record Cash / Part Payment
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--accent-lime)]/40 bg-[var(--accent-lime)]/10 px-4 py-3 text-xs font-semibold text-[var(--accent-lime)]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4 Integrated Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "verify" as FeesTab, label: `Verify UPI (${pendingClaims.length})` },
          {
            id: "whatsapp" as FeesTab,
            label: `WhatsApp Replies & Message All (${unreadMessages.length})`,
          },
          { id: "reminders" as FeesTab, label: "Templates & Plans" },
          { id: "receipts" as FeesTab, label: `Receipts (${verifiedPayments.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-bold ${
              tab === t.id
                ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Verify UPI Claims */}
      {tab === "verify" && (
        <div className="space-y-4">
          {pendingClaims.length === 0 ? (
            <div className="gp-card p-8 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-[var(--accent-lime)]" />
              <p className="font-display text-base font-bold">
                All UPI claims verified
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Test a member UPI submission at{" "}
                <Link
                  href={`/pay/${members[0]?.paymentToken ?? "pay-aarav-1001"}`}
                  className="text-[var(--accent-lime)] underline"
                >
                  /pay/{members[0]?.paymentToken}
                </Link>
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingClaims.map((claim) => {
                const member = members.find((m) => m.id === claim.memberId);
                const dupUtr = Boolean(claim.utr && usedUtrs.has(claim.utr));
                return (
                  <div key={claim.id} className="gp-card space-y-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-display text-base font-bold">
                            {claim.memberName}
                          </p>
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400">
                            Says paid
                          </span>
                          {claim.isPartial && (
                            <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold text-sky-400">
                              Part Payment
                            </span>
                          )}
                        </div>
                        <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                          {claim.planName} · {claim.upiApp ?? "UPI"} · Ref{" "}
                          {claim.receiptNumber}
                        </p>
                      </div>
                      <p className="tabular-nums font-display text-2xl font-extrabold text-[var(--accent-lime)]">
                        ₹{claim.amount.toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">UTR</span>
                        <span className="tabular-nums font-bold">
                          {claim.utr ?? "—"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">
                          Balance After
                        </span>
                        <span className="tabular-nums font-bold">
                          ₹{claim.balanceAfter.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold">
                        <ShieldCheck
                          className={`h-3.5 w-3.5 ${
                            dupUtr ? "text-rose-400" : "text-emerald-400"
                          }`}
                        />
                        <span
                          className={dupUtr ? "text-rose-400" : "text-emerald-400"}
                        >
                          {dupUtr
                            ? "Warning: Duplicate UTR detected"
                            : "Unique UTR · Paid to " + gym.upiId}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => rejectPaymentClaim(claim.id)}
                        className="gp-btn-ghost flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs text-rose-400"
                      >
                        <XCircle className="h-4 w-4" />
                        Not received
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmClaim(claim.id)}
                        className="gp-btn-lime flex flex-[1.5] items-center justify-center gap-1.5 px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm &amp; Send Receipt
                      </button>
                    </div>

                    {member && (
                      <Link
                        href={`/pay/${member.paymentToken}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:underline"
                      >
                        Preview Member UPI Page
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Integrated WhatsApp Replies & Message to All */}
      {tab === "whatsapp" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Message to All Broadcast Composer */}
          <div className="space-y-4 lg:col-span-5">
            <form
              onSubmit={handleSendBroadcast}
              className="gp-card space-y-3.5 p-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-[var(--accent-lime)]" />
                  <h2 className="font-display text-base font-bold">
                    Message to All (WhatsApp)
                  </h2>
                </div>
                <span className="tabular-nums rounded-full bg-[var(--accent-lime)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-lime)]">
                  {broadcastRecipientsCount} consented
                </span>
              </div>

              <select
                value={bcAudience}
                onChange={(e) =>
                  setBcAudience(e.target.value as BroadcastAudience)
                }
                className="gp-input w-full px-3 text-xs font-bold"
              >
                <option value="all">All Consented Members</option>
                <option value="overdue_due">Overdue &amp; Due Soon Only</option>
                <option value="active">Active Members Only</option>
                <option value="Morning">Morning Batch</option>
                <option value="Evening">Evening Batch</option>
                <option value="PT">PT Batch</option>
              </select>

              <input
                type="text"
                required
                value={bcTitle}
                onChange={(e) => setBcTitle(e.target.value)}
                placeholder="Announcement Title"
                className="gp-input w-full px-3.5 text-sm font-semibold"
              />

              <textarea
                rows={4}
                required
                value={bcMessage}
                onChange={(e) => setBcMessage(e.target.value)}
                placeholder="Type your WhatsApp announcement..."
                className="gp-input w-full p-3.5 text-sm"
              />

              <button
                type="submit"
                disabled={bcSending}
                className="gp-btn-lime flex w-full items-center justify-center gap-2 py-3 text-xs"
              >
                <Send className="h-4 w-4" />
                {bcSending
                  ? "Sending..."
                  : `Send to All (${broadcastRecipientsCount} Members)`}
              </button>
            </form>

            {/* Broadcast Log */}
            <div className="gp-card overflow-hidden">
              <div className="border-b border-[var(--border-subtle)] px-5 py-3">
                <h3 className="font-display text-sm font-bold">
                  Recent Broadcasts ({broadcasts.length})
                </h3>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {broadcasts.slice(0, 4).map((b) => (
                  <div key={b.id} className="px-5 py-3 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span>{b.title}</span>
                      <span className="tabular-nums text-[var(--accent-lime)]">
                        {b.recipientCount} sent
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[var(--text-muted)]">
                      {b.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Member WhatsApp Replies Inbox */}
          <div className="space-y-4 lg:col-span-7">
            <div className="gp-card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-[var(--accent-lime)]" />
                  <h2 className="font-display text-base font-bold">
                    WhatsApp Member Replies
                  </h2>
                </div>
                <span className="tabular-nums rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-400">
                  {unreadMessages.length} unread
                </span>
              </div>

              {/* Simulate Inbound Webhook Message */}
              <div className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:grid-cols-12">
                <select
                  value={simMemberId}
                  onChange={(e) => setSimMemberId(e.target.value)}
                  className="gp-input px-2.5 text-xs font-semibold sm:col-span-4"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={simBody}
                  onChange={(e) => setSimBody(e.target.value)}
                  placeholder="Simulate incoming member WhatsApp..."
                  className="gp-input px-3 text-xs sm:col-span-5"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!simBody.trim()) return;
                    receiveSimulatedWhatsAppMessage(simMemberId, simBody);
                    setSimBody("");
                  }}
                  className="gp-btn-ghost px-3 text-xs sm:col-span-3"
                >
                  Simulate Inbound
                </button>
              </div>

              <div className="space-y-3">
                {whatsappMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-bold">
                          {msg.memberName}
                        </span>
                        <span className="tabular-nums ml-2 text-[var(--text-muted)]">
                          +91 {msg.memberPhone}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          msg.status === "unread"
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {msg.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm">{msg.body}</p>

                    {msg.replyText ? (
                      <div className="mt-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                        <span className="font-bold text-emerald-400">
                          Your Reply:{" "}
                        </span>
                        <span>{msg.replyText}</span>
                      </div>
                    ) : (
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[msg.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [msg.id]: e.target.value,
                            }))
                          }
                          placeholder="Write reply on WhatsApp..."
                          className="gp-input flex-1 px-3 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void handleReplySubmit(msg.id)}
                          className="gp-btn-lime px-4 text-xs"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Multilingual Reminder Templates & Plans */}
      {tab === "reminders" && (
        <div className="space-y-6">
          <div className="gp-card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">
                  WhatsApp Fee Reminder Templates
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Variables: <code>{"{{name}}"}</code>,{" "}
                  <code>{"{{amount}}"}</code>, <code>{"{{dueDate}}"}</code>,{" "}
                  <code>{"{{payLink}}"}</code>, <code>{"{{gymName}}"}</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleBulkReminders()}
                className="gp-btn-lime inline-flex items-center gap-2 px-4 py-2 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                Send Due/Overdue Reminders
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "before_3d" as ReminderTiming, label: "3 Days Before" },
                  { id: "on_due" as ReminderTiming, label: "On Due Date" },
                  { id: "after_due" as ReminderTiming, label: "After Due" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTplTiming(t.id)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold ${
                      tplTiming === t.id
                        ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "en" as ReminderLanguage, label: "English" },
                  { id: "hi" as ReminderLanguage, label: "हिन्दी" },
                  { id: "ta" as ReminderLanguage, label: "தமிழ்" },
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setTplLang(l.id)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold ${
                      tplLang === l.id
                        ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={currentTemplate?.body ?? ""}
              onChange={(e) =>
                updateReminderTemplate(tplTiming, tplLang, e.target.value)
              }
              className="gp-input w-full p-4 text-sm leading-relaxed"
            />
          </div>

          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPlanName.trim() || Number(newPlanPrice) <= 0) return;
                addPlan({
                  name: newPlanName,
                  price: Number(newPlanPrice),
                  durationDays: Number(newPlanDays) || 30,
                });
                setNewPlanName("");
                setNewPlanPrice("");
                setNewPlanDays("");
              }}
              className="gp-card grid gap-3 p-5 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="Custom Plan Name"
                className="gp-input px-3.5 text-sm"
              />
              <input
                type="number"
                required
                min={100}
                value={newPlanPrice}
                onChange={(e) => setNewPlanPrice(e.target.value)}
                placeholder="Price (₹)"
                className="tabular-nums gp-input px-3.5 text-sm"
              />
              <input
                type="number"
                required
                min={1}
                value={newPlanDays}
                onChange={(e) => setNewPlanDays(e.target.value)}
                placeholder="Days (e.g. 60)"
                className="tabular-nums gp-input px-3.5 text-sm"
              />
              <button type="submit" className="gp-btn-lime text-xs">
                + Add Custom Plan
              </button>
            </form>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p) => (
                <div key={p.id} className="gp-card space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold">
                      {p.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => updatePlan(p.id, { active: !p.active })}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.active
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-slate-500/20 text-slate-400"
                      }`}
                    >
                      {p.active ? "Active" : "Off"}
                    </button>
                  </div>
                  <p className="tabular-nums font-display text-3xl font-extrabold text-[var(--accent-lime)]">
                    ₹{p.price.toLocaleString("en-IN")}
                  </p>
                  <p className="tabular-nums text-xs text-[var(--text-muted)]">
                    {p.durationDays} days · {p.isCustom ? "Custom" : "Standard"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Verified Receipts Ledger */}
      {tab === "receipts" && (
        <div className="gp-card overflow-hidden">
          <div className="divide-y divide-[var(--border-subtle)]">
            {verifiedPayments.map((p) => {
              const member = members.find((m) => m.id === p.memberId);
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {p.memberName} ·{" "}
                      <span className="tabular-nums text-[var(--accent-lime)]">
                        ₹{p.amount.toLocaleString("en-IN")}
                      </span>
                    </p>
                    <p className="tabular-nums text-[var(--text-muted)]">
                      {p.receiptNumber} · {p.mode}
                      {p.upiApp ? ` (${p.upiApp})` : ""} ·{" "}
                      {p.isPartial
                        ? `Partial (Balance ₹${p.balanceAfter})`
                        : "Full Paid"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void downloadPaymentReceiptPdf(gym, member, p)
                    }
                    className="gp-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--accent-lime)]" />
                    PDF Receipt
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Record Cash / Part Payment Modal */}
      {showDirectModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleDirectSubmit}
            className="gp-card w-full max-w-md space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-5 w-5 text-[var(--accent-lime)]" />
                <h2 className="font-display text-lg font-bold">
                  Record Cash / Part Payment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectModal(false)}
                className="rounded-full p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <select
              value={dirMemberId}
              onChange={(e) => {
                const m = members.find((x) => x.id === e.target.value);
                setDirMemberId(e.target.value);
                if (m) {
                  setDirPlanId(m.planId);
                  setDirAmount(
                    String(m.amountPending > 0 ? m.amountPending : m.feeAmount)
                  );
                }
              }}
              className="gp-input w-full px-3 text-sm font-semibold"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} (Pending ₹{m.amountPending})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={dirPlanId}
                onChange={(e) => {
                  const p = plans.find((x) => x.id === e.target.value);
                  setDirPlanId(e.target.value);
                  if (p) setDirAmount(String(p.price));
                }}
                className="gp-input px-3 text-xs font-semibold"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (₹{p.price})
                  </option>
                ))}
              </select>

              <select
                value={dirMode}
                onChange={(e) => setDirMode(e.target.value as PaymentMode)}
                className="gp-input px-3 text-xs font-semibold"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <input
              type="number"
              required
              min={1}
              value={dirAmount}
              onChange={(e) => setDirAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="tabular-nums gp-input w-full px-3.5 text-base font-extrabold"
            />

            <button type="submit" className="gp-btn-lime w-full py-3 text-sm">
              Save &amp; Generate Receipt
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
