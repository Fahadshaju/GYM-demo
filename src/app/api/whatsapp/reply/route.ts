import { NextResponse } from "next/server";
import { sendMetaWhatsAppText } from "@/lib/server/meta-whatsapp";

export async function POST(request: Request) {
  const timestamp = new Date().toISOString();
  try {
    const body = (await request.json().catch(() => ({}))) as {
      to?: string;
      replyText?: string;
    };

    if (!body.replyText?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Reply text is required.", timestamp },
        { status: 400 }
      );
    }

    const result = await sendMetaWhatsAppText({
      to: body.to ?? "9820144120",
      body: body.replyText.trim(),
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: true, simulated: true, timestamp });
  }
}
