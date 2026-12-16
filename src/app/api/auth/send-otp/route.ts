import { NextResponse } from "next/server";
import {
  createOtpChallenge,
  isValidIndianPhone10,
  normalizeIndianPhone10,
} from "@/lib/server/otp";
import { sendMetaWhatsAppText } from "@/lib/server/meta-whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { phone?: string };
    const phone = normalizeIndianPhone10(body.phone || "");

    if (!isValidIndianPhone10(phone)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Enter a valid 10-digit Indian WhatsApp number (starting with 6-9).",
        },
        { status: 400 }
      );
    }

    const challenge = createOtpChallenge(phone);
    const delivery = await sendMetaWhatsAppText({
      to: phone,
      body: `Your GymPulse verification code is ${challenge.otp}. Valid for 5 minutes. Do not share this code.`,
    });

    if (!delivery.ok && !delivery.simulated) {
      return NextResponse.json(
        {
          ok: false,
          error: delivery.error || "Failed to dispatch WhatsApp OTP.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      simulated: challenge.simulated,
      phone: challenge.phone,
      token: challenge.token,
      expiresAt: challenge.expiresAt,
      demoOtp: challenge.simulated ? challenge.otp : undefined,
      message: challenge.simulated
        ? "Simulation mode active: use demo OTP 123456."
        : `6-digit OTP sent to +91 ${challenge.phone} on WhatsApp.`,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Could not send OTP.",
      },
      { status: 400 }
    );
  }
}
