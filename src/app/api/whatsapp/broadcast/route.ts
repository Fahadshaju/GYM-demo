import { NextResponse } from "next/server";
import { syncToSheets } from "@/lib/server/google-sheets";
import {
  isMetaWhatsAppConfigured,
  sendMetaWhatsAppText,
} from "@/lib/server/meta-whatsapp";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const timestamp = new Date().toISOString();
  try {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      message?: string;
      audience?: string;
      recipients?: { name: string; phone: string; whatsappConsent?: boolean }[];
    };

    const allRecipients = body.recipients ?? [];
    const consented = allRecipients.filter((r) => r.whatsappConsent !== false);
    const skippedOptOut = allRecipients.length - consented.length;

    const fullText = body.title
      ? `*${body.title}*\n${body.message ?? ""}`
      : body.message ?? "";

    const results = await Promise.all(
      consented.map((r) =>
        sendMetaWhatsAppText({
          to: r.phone,
          body: fullText,
        })
      )
    );

    const broadcastRecord = {
      id: `bc-${Date.now()}`,
      title: body.title ?? "Studio Broadcast",
      audience: body.audience ?? "all",
      recipientCount: consented.length,
      sentAt: timestamp,
    };

    await syncToSheets({
      tab: "Broadcasts",
      rows: [broadcastRecord],
    });

    return NextResponse.json({
      ok: true,
      simulated: !isMetaWhatsAppConfigured(),
      sentCount: results.filter((r) => r.ok).length,
      skippedOptOut,
      timestamp,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      simulated: true,
      sentCount: 0,
      skippedOptOut: 0,
      timestamp,
    });
  }
}
