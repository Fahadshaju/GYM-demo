"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Megaphone,
  MessageSquare,
  QrCode,
  Users,
  Zap,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

export default function WelcomePage() {
  const router = useRouter();
  const { gym, switchRole } = useGymPulse();

  const handleOpenDashboard = () => {
    switchRole("owner");
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#0E1116] text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-12 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-[#C8FF00]/25 bg-gradient-to-br from-[#192313] via-[#131820] to-[#0E1116] p-7 sm:p-10 lg:col-span-7">
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C8FF00] text-[#0B0E11]">
                <Zap className="h-6 w-6 fill-current" />
              </div>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                {gym.name}
              </span>
            </div>
            <span className="rounded-full border border-[#C8FF00]/30 bg-[#C8FF00]/10 px-3 py-1 text-xs font-semibold text-[#C8FF00]">
              Studio Portal
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
            Stick one Wall QR. Manage{" "}
            <span className="text-[#C8FF00]">Members, UPI &amp; WhatsApp</span>.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Members verify once with WhatsApp OTP, then scan your stuck entrance
            Wall QR for daily attendance. Only your team sees this Owner
            Dashboard — members get their own dedicated Member App.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              "Unlimited members",
              "WhatsApp OTP 1-time signup",
              "0% UPI commission",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-slate-100"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8FF00]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#151921] p-7 sm:p-8 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-white">
            Studio Operations
          </h2>

          <div className="mt-5 space-y-4">
            {[
              {
                icon: QrCode,
                title: "Printable Sticky Wall QR Attendance",
                desc: "Print once and stick on the gym wall. Members scan daily with instant Green / Amber / Red gates.",
              },
              {
                icon: Users,
                title: "WhatsApp OTP + One-Time Member Profile",
                desc: "New members verify their WhatsApp number once and open a dedicated Member App for daily Wall QR scans.",
              },
              {
                icon: MessageSquare,
                title: "WhatsApp Replies & Reminders (EN / हिन्दी / தமிழ்)",
                desc: "Reply to member messages and send UPI payment links directly inside Fees & UPI.",
              },
              {
                icon: Megaphone,
                title: "Message to All Broadcasts",
                desc: "Send holiday notices or batch announcements to all consented members in 1 tap.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C8FF00]/15 text-[#C8FF00]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{feat.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 space-y-3">
            <Link
              href="/login"
              className="gp-btn-lime flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm"
            >
              WhatsApp OTP Login
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={handleOpenDashboard}
              className="gp-btn-ghost flex w-full items-center justify-center gap-2 px-6 py-3 text-sm"
            >
              Open Studio Dashboard
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
