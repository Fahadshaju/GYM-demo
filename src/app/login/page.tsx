"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { useGymPulse } from "@/lib/gympulse-store";

export default function WhatsAppOtpLoginPage() {
  const router = useRouter();
  const { gym, apiStatus, loginWithVerifiedWhatsAppPhone } = useGymPulse();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendOtpRequest = async (targetPhone: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: targetPhone }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        token?: string;
        phone?: string;
        simulated?: boolean;
        demoOtp?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setError(data.error || "Could not send WhatsApp OTP.");
        return;
      }
      setPhone(data.phone || targetPhone);
      setOtpToken(data.token);
      setDemoHint(
        data.simulated
          ? `Simulation mode active: enter demo OTP ${data.demoOtp || "123456"}`
          : data.message || `6-digit OTP sent to +91 ${data.phone}`
      );
      if (data.simulated && data.demoOtp) {
        setOtp(data.demoOtp);
      } else {
        setOtp("");
      }
      setStep("otp");
      setCooldown(30);
    } catch {
      setError("Network error while sending WhatsApp OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtpRequest(phone);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp, token: otpToken }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        phone?: string;
      };
      if (!res.ok || !data.ok || !data.phone) {
        setError(data.error || "Invalid OTP code.");
        return;
      }

      const loggedUser = loginWithVerifiedWhatsAppPhone(data.phone);
      if (loggedUser.role === "owner") {
        router.push("/");
      } else if (loggedUser.role === "staff") {
        router.push("/scan");
      } else {
        router.push("/member");
      }
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoOtp = async (presetPhone: string) => {
    setPhone(presetPhone);
    await sendOtpRequest(presetPhone);
  };

  const waModeLabel =
    apiStatus.metaWhatsApp === "connected"
      ? "Meta WhatsApp Cloud API Live"
      : "Simulation Mode (Demo OTP: 123456)";

  return (
    <div className="min-h-screen bg-[#0E1116] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/welcome"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#151921] text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#151921] px-3 py-1 text-[11px] font-semibold text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus.metaWhatsApp === "connected"
                  ? "bg-emerald-400"
                  : "bg-[#C8FF00]"
              }`}
            />
            {waModeLabel}
          </span>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#151921] p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C8FF00] text-[#0B0E11]">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white">
                {gym.name}
              </h1>
              <p className="text-xs text-slate-400">
                One-time WhatsApp OTP Sign-Up &amp; Login
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <MessageCircle className="h-4 w-4 shrink-0" />
              Verify with WhatsApp Once
            </p>
            <p className="mt-1 text-slate-300">
              Members open their personal Member App (Wall QR Check-In, My Pass
              &amp; UPI Receipts). Only the Gym Owner &amp; Front Desk see the
              studio dashboard.
            </p>
          </div>

          {step === "phone" ? (
            <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  WhatsApp Number (10-digit Indian mobile)
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-[#1C222D]">
                  <span className="tabular-nums flex items-center gap-1.5 border-r border-white/10 px-3.5 py-3 text-xs font-bold text-[#C8FF00]">
                    <Smartphone className="h-3.5 w-3.5" />
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876500001"
                    className="tabular-nums w-full bg-transparent px-3.5 py-3 text-sm font-semibold text-white outline-none placeholder:text-slate-500"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#C8FF00] px-5 py-3 text-sm font-extrabold text-[#0B0E11] transition hover:bg-[#d5ff38] disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                {loading ? "Sending OTP..." : "Send WhatsApp OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1C222D] px-3.5 py-2.5 text-xs">
                <span className="tabular-nums font-semibold text-slate-200">
                  +91 {phone}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setError(null);
                  }}
                  className="font-bold text-[#C8FF00] hover:underline"
                >
                  Change
                </button>
              </div>

              {demoHint && (
                <p className="rounded-xl border border-[#C8FF00]/30 bg-[#C8FF00]/10 px-3 py-2 text-xs font-semibold text-[#C8FF00]">
                  {demoHint}
                </p>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Enter 6-Digit WhatsApp OTP
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-[#1C222D] px-3">
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="tabular-nums w-full bg-transparent px-3 py-3 text-center font-mono text-lg font-extrabold tracking-[0.35em] text-white outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#C8FF00] px-5 py-3 text-sm font-extrabold text-[#0B0E11] transition hover:bg-[#d5ff38] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => void sendOtpRequest(phone)}
                className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-400 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : "Resend WhatsApp OTP"}
              </button>
            </form>
          )}

          {/* Instant Demo Presets */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C8FF00]" />
              Quick WhatsApp Test Presets
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleQuickDemoOtp("9876500001")}
                className="rounded-xl border border-white/10 bg-[#1C222D] px-3 py-2.5 text-left text-xs hover:border-[#C8FF00]/50"
              >
                <span className="block font-bold text-[#C8FF00]">
                  New Member
                </span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  +91 9876500001 (1st Setup)
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleQuickDemoOtp("9820144120")}
                className="rounded-xl border border-white/10 bg-[#1C222D] px-3 py-2.5 text-left text-xs hover:border-[#C8FF00]/50"
              >
                <span className="block font-bold text-white">
                  Returning Member
                </span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  +91 9820144120 (Member UI)
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleQuickDemoOtp(gym.ownerPhone)}
                className="rounded-xl border border-white/10 bg-[#1C222D] px-3 py-2.5 text-left text-xs hover:border-[#C8FF00]/50"
              >
                <span className="block font-bold text-white">Gym Owner</span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  +91 {gym.ownerPhone} (Admin)
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleQuickDemoOtp("9845022334")}
                className="rounded-xl border border-white/10 bg-[#1C222D] px-3 py-2.5 text-left text-xs hover:border-[#C8FF00]/50"
              >
                <span className="block font-bold text-white">Front Desk</span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  +91 9845022334 (Staff)
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
