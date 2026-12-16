"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  MessageSquare,
  Search,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { ImportMembersModal } from "@/components/members/ImportMembersModal";
import { statusBadgeClass } from "@/lib/gympulse-seed";
import { useGymPulse } from "@/lib/gympulse-store";
import { MemberStatus } from "@/types/gympulse";

const STATUS_FILTERS: { id: "all" | MemberStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "due_soon", label: "Due Soon" },
  { id: "overdue", label: "Overdue" },
  { id: "paused", label: "Paused" },
  { id: "expired", label: "Expired" },
];

export default function MembersPage() {
  const { members, plans, addMember } = useGymPulse();

  const [filter, setFilter] = useState<"all" | MemberStatus>("all");
  const [query, setQuery] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("26");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [batch, setBatch] = useState<"Morning" | "Evening" | "PT">("Morning");
  const [joinDate, setJoinDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]
  );
  const [whatsappConsent, setWhatsappConsent] = useState(true);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: members.length };
    for (const m of members) {
      map[m.status] = (map[m.status] ?? 0) + 1;
    }
    return map;
  }, [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      const matchFilter = filter === "all" ? true : m.status === filter;
      const matchSearch =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        (m.email ?? "").toLowerCase().includes(q) ||
        m.planName.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [members, filter, query]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMember({
      fullName,
      age: Number(age) || 26,
      email: email || undefined,
      phone,
      photoUrl: photoUrl || undefined,
      planId,
      batch,
      joinDate,
      dueDate,
      whatsappConsent,
    });
    setFullName("");
    setPhone("");
    setEmail("");
    setPhotoUrl("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Members
          </h1>
          <p className="tabular-nums text-xs text-[var(--text-muted)] sm:text-sm">
            {members.length} total · {counts.overdue ?? 0} overdue ·{" "}
            {counts.due_soon ?? 0} due soon
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="gp-btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <Upload className="h-4 w-4 text-[var(--accent-lime)]" />
            Import CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="gp-btn-lime inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, phone, email, or plan..."
            className="gp-input w-full pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-all ${
                filter === f.id
                  ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
              }`}
            >
              {f.label}{" "}
              <span className="tabular-nums opacity-80">
                ({counts[f.id] ?? 0})
              </span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="gp-card p-8 text-center">
          <p className="font-display text-base font-bold">No members match</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing the filter or add a new member.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((m) => (
            <Link
              key={m.id}
              href={`/members/${m.id}`}
              className="gp-card flex items-center justify-between gap-3 p-4 transition-opacity hover:opacity-90"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--bg-elevated)] font-display text-sm font-extrabold text-[var(--accent-lime)]">
                  {m.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.photoUrl}
                      alt={m.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    m.fullName
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-display text-sm font-bold">
                      {m.fullName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(
                        m.status
                      )}`}
                    >
                      {m.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                    +91 {m.phone} · {m.planName} · Due {m.dueDate}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                    {m.amountPending > 0 && (
                      <span className="tabular-nums font-bold text-rose-400">
                        Pending ₹{m.amountPending.toLocaleString("en-IN")}
                      </span>
                    )}
                    {m.whatsappConsent && (
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <MessageSquare className="h-3 w-3 text-emerald-400" />
                        WA OK
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            </Link>
          ))}
        </div>
      )}

      {showImport && (
        <ImportMembersModal onClose={() => setShowImport(false)} />
      )}

      {showAdd && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="gp-card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Add Member</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-full p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5">
              <div className="flex items-center gap-3">
                <label className="gp-btn-ghost inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-xs">
                  <Camera className="h-4 w-4 text-[var(--accent-lime)]" />
                  {photoUrl ? "Photo Selected" : "Member Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                  />
                </label>
                {photoUrl && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="gp-input col-span-2 px-3.5 text-sm"
                />
                <input
                  type="number"
                  min={14}
                  max={85}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Age"
                  className="tabular-nums gp-input px-3 text-sm"
                />
              </div>

              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit WhatsApp Number"
                className="tabular-nums gp-input w-full px-3.5 text-sm"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Google Email (for member login)"
                className="gp-input w-full px-3.5 text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className="gp-input px-3 text-xs font-semibold"
                >
                  {plans
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.price})
                      </option>
                    ))}
                </select>
                <select
                  value={batch}
                  onChange={(e) =>
                    setBatch(e.target.value as "Morning" | "Evening" | "PT")
                  }
                  className="gp-input px-3 text-xs font-semibold"
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="PT">PT</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                    Join Date
                  </label>
                  <input
                    type="date"
                    value={joinDate}
                    onChange={(e) => setJoinDate(e.target.value)}
                    className="tabular-nums gp-input w-full px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="tabular-nums gp-input w-full px-3 text-xs"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={whatsappConsent}
                  onChange={(e) => setWhatsappConsent(e.target.checked)}
                  className="h-4 w-4 accent-[#C8FF00]"
                />
                <span>Member consents to WhatsApp messages &amp; receipts</span>
              </label>

              <button
                type="submit"
                className="gp-btn-lime w-full py-2.5 text-sm"
              >
                Save Member
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
