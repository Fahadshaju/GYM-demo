"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ImagePlus, Zap } from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

export default function GymSetupPage() {
  const router = useRouter();
  const { gym, plans, updateGymProfile, updatePlan } = useGymPulse();

  const [name, setName] = useState(gym.name);
  const [ownerPhone, setOwnerPhone] = useState(gym.ownerPhone);
  const [address, setAddress] = useState(gym.address);
  const [upiId, setUpiId] = useState(gym.upiId);
  const [openingHours, setOpeningHours] = useState(gym.openingHours);
  const [logoUrl, setLogoUrl] = useState(gym.logoUrl ?? "");
  const [monthlyPrice, setMonthlyPrice] = useState(
    String(plans.find((p) => p.name === "Monthly")?.price ?? 1500)
  );
  const [quarterlyPrice, setQuarterlyPrice] = useState(
    String(plans.find((p) => p.name === "Quarterly")?.price ?? 4000)
  );

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateGymProfile(
      {
        name: name.trim() || gym.name,
        ownerPhone:
          ownerPhone.replace(/\D/g, "").slice(-10) || gym.ownerPhone,
        address: address.trim(),
        upiId: upiId.trim(),
        openingHours: openingHours.trim(),
        logoUrl: logoUrl || undefined,
      },
      true
    );

    const mPlan = plans.find((p) => p.name === "Monthly");
    const qPlan = plans.find((p) => p.name === "Quarterly");
    if (mPlan && Number(monthlyPrice) > 0) {
      updatePlan(mPlan.id, { price: Number(monthlyPrice) });
    }
    if (qPlan && Number(quarterlyPrice) > 0) {
      updatePlan(qPlan.id, { price: Number(quarterlyPrice) });
    }

    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-lime)] text-[var(--accent-ink)]">
              <Zap className="h-4 w-4 fill-current" />
            </div>
            <span className="font-display text-base font-extrabold">
              Studio Setup
            </span>
          </div>
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            White-Label
          </span>
        </div>

        <form onSubmit={handleSave} className="gp-card space-y-4 p-6 sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              Configure Your Gym
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Used on Wall QR posters, UPI payment links, WhatsApp messages &amp;
              PDF receipts.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Gym Logo"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Zap className="h-7 w-7 text-[var(--accent-lime)]" />
              )}
            </div>
            <label className="gp-btn-ghost inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs">
              <ImagePlus className="h-4 w-4" />
              Upload Gym Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                Gym Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="gp-input w-full px-3.5 text-sm font-medium"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                Owner WhatsApp Number (10-digit)
              </label>
              <input
                type="tel"
                required
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="9845011223"
                className="tabular-nums gp-input w-full px-3.5 text-sm font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Gym Address
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="gp-input w-full px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Owner UPI ID
            </label>
            <input
              type="text"
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourgym@okhdfcbank"
              className="gp-input w-full px-3.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Opening Hours
            </label>
            <input
              type="text"
              required
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              className="gp-input w-full px-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                Monthly Fee (₹)
              </label>
              <input
                type="number"
                min={100}
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                className="tabular-nums gp-input w-full px-3.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                Quarterly Fee (₹)
              </label>
              <input
                type="number"
                min={100}
                value={quarterlyPrice}
                onChange={(e) => setQuarterlyPrice(e.target.value)}
                className="tabular-nums gp-input w-full px-3.5 text-sm font-bold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="gp-btn-lime flex w-full items-center justify-center gap-2 px-5 py-3 text-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save Studio &amp; Open Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}
