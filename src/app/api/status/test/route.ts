import { NextResponse } from "next/server";
import { testSupabaseConnection } from "@/lib/server/supabase-admin";
import {
  isWebhookConfigured,
  testMetaWhatsAppConnection,
} from "@/lib/server/meta-whatsapp";
import { testGoogleSheetsConnection } from "@/lib/server/google-sheets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const [supabase, metaWhatsApp, googleSheets] = await Promise.all([
    testSupabaseConnection(),
    testMetaWhatsAppConnection(),
    testGoogleSheetsConnection(),
  ]);

  const webhookConfigured = isWebhookConfigured();
  const whatsappWebhook = webhookConfigured
    ? {
        key: "whatsappWebhook" as const,
        status: "connected" as const,
        message:
          "Webhook endpoint /api/whatsapp/webhook ready with META_WEBHOOK_VERIFY_TOKEN.",
      }
    : {
        key: "whatsappWebhook" as const,
        status: "simulation" as const,
        message:
          "Webhook endpoint /api/whatsapp/webhook ready in local simulation mode (default token: gympulse-webhook-verify).",
      };

  return NextResponse.json({
    ok: true,
    results: {
      supabase,
      metaWhatsApp,
      whatsappWebhook,
      googleSheets,
    },
    timestamp: new Date().toISOString(),
  });
}
