import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const expected = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200 });
  }

  return NextResponse.json({
    ok: true,
    webhookConfigured: Boolean(expected),
    message: "Meta WhatsApp Webhook endpoint ready.",
  });
}

export async function POST(request: Request) {
  const timestamp = new Date().toISOString();
  try {
    const payload = (await request.json().catch(() => ({}))) as {
      entry?: {
        changes?: {
          value?: {
            contacts?: { profile?: { name?: string }; wa_id?: string }[];
            messages?: {
              id?: string;
              from?: string;
              text?: { body?: string };
              timestamp?: string;
            }[];
            statuses?: {
              id?: string;
              status?: string;
              recipient_id?: string;
              errors?: {
                code?: number;
                title?: string;
                message?: string;
                error_data?: { details?: string };
              }[];
            }[];
          };
        }[];
      }[];
    };

    const parsed: {
      id: string;
      from: string;
      name: string;
      body: string;
    }[] = [];
    const statuses: {
      id?: string;
      status?: string;
      recipient_id?: string;
      errors?: {
        code?: number;
        title?: string;
        message?: string;
        error_data?: { details?: string };
      }[];
    }[] = [];

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const val = change.value;
        const contacts = val?.contacts ?? [];
        for (const msg of val?.messages ?? []) {
          const from = msg.from ?? "";
          const contact = contacts.find((c) => c.wa_id === from);
          parsed.push({
            id: msg.id ?? `wa-${Date.now()}`,
            from,
            name: contact?.profile?.name ?? "Gym Member",
            body: msg.text?.body ?? "",
          });
        }
        for (const st of val?.statuses ?? []) {
          statuses.push({
            id: st.id,
            status: st.status,
            recipient_id: st.recipient_id,
            errors: st.errors,
          });
        }
      }
    }

    console.log(
      JSON.stringify({
        event: "whatsapp_webhook",
        inboundCount: parsed.length,
        statuses,
      })
    );

    const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supaServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supaUrl && supaServiceKey && parsed.length > 0) {
      const admin = createClient(supaUrl, supaServiceKey);
      for (const item of parsed) {
        await admin
          .from("whatsapp_messages")
          .insert({
            member_name: item.name,
            member_phone: item.from.slice(-10),
            direction: "inbound",
            body: item.body,
            status: "unread",
          })
          .then(() => {}, () => {});
      }
    }

    return NextResponse.json({
      ok: true,
      receivedCount: parsed.length,
      messages: parsed,
      timestamp,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      receivedCount: 0,
      messages: [],
      timestamp,
    });
  }
}
