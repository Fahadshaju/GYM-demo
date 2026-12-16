import { NextResponse } from "next/server";
import { isGoogleSheetsConfigured } from "@/lib/server/google-sheets";
import {
  isMetaWhatsAppConfigured,
  isWebhookConfigured,
} from "@/lib/server/meta-whatsapp";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseOk = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return NextResponse.json({
    supabase: supabaseOk ? "connected" : "simulation",
    metaWhatsApp: isMetaWhatsAppConfigured() ? "connected" : "simulation",
    whatsappWebhook: isWebhookConfigured() ? "connected" : "simulation",
    googleSheets: isGoogleSheetsConfigured() ? "connected" : "simulation",
    timestamp: new Date().toISOString(),
  });
}
