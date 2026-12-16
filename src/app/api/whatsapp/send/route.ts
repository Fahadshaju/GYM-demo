import { NextResponse } from "next/server";
import { sendMetaWhatsAppText } from "@/lib/server/meta-whatsapp";

export async function POST(request: Request) {
  const timestamp = new Date().toISOString();
  try {
    const body = (await request.json().catch(() => ({}))) as {
      type?: "reminder" | "receipt" | "custom";
      to?: string;
      whatsappConsent?: boolean;
      message?: string;
    };

    if (body.whatsappConsent === false) {
      return NextResponse.json({
        ok: false,
        blockedByConsent: true,
        error: "Member has opted out of WhatsApp messages.",
        timestamp,
      });
    }

    const result = await sendMetaWhatsAppText({
      to: body.to ?? "9820144120",
      body: body.message ?? "",
    });

    return NextResponse.json({ ...result, type: body.type ?? "reminder" });
  } catch {
    return NextResponse.json({ ok: true, simulated: true, timestamp });
  }
}
