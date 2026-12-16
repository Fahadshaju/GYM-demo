import { NextResponse } from "next/server";
import { verifyOtpChallenge } from "@/lib/server/otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      phone?: string;
      otp?: string;
      token?: string;
    };

    const result = verifyOtpChallenge(
      body.phone || "",
      body.otp || "",
      body.token || ""
    );

    if (!result.valid) {
      return NextResponse.json(
        { ok: false, error: result.reason || "Invalid OTP." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      phone: result.phone,
      verifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "OTP verification failed.",
      },
      { status: 400 }
    );
  }
}
