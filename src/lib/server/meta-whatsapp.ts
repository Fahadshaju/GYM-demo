export function isMetaWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.META_PHONE_NUMBER_ID && process.env.META_ACCESS_TOKEN
  );
}

export function isWebhookConfigured(): boolean {
  return Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN);
}

export function normalizeIndianPhone(phone: string): string {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function sendMetaWhatsAppText(input: {
  to: string;
  body: string;
}) {
  const timestamp = new Date().toISOString();
  const to = normalizeIndianPhone(input.to);

  if (!isMetaWhatsAppConfigured()) {
    return {
      ok: true,
      simulated: true,
      to,
      body: input.body,
      timestamp,
    };
  }

  try {
    const endpoint = `https://graph.facebook.com/v21.0/${process.env.META_PHONE_NUMBER_ID}/messages`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: input.body },
      }),
    });

    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      simulated: false,
      status: res.status,
      to,
      data,
      timestamp,
    };
  } catch (err) {
    return {
      ok: false,
      simulated: false,
      to,
      error: err instanceof Error ? err.message : "Meta WhatsApp API failed",
      timestamp,
    };
  }
}

export async function testMetaWhatsAppConnection(): Promise<{
  key: "metaWhatsApp";
  status: "connected" | "simulation" | "error";
  message: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}> {
  if (!isMetaWhatsAppConfigured()) {
    return {
      key: "metaWhatsApp",
      status: "simulation",
      message:
        "META_PHONE_NUMBER_ID / META_ACCESS_TOKEN not set — OTP & WhatsApp routes running in demo simulation (OTP: 123456).",
    };
  }

  const start = Date.now();
  try {
    const endpoint = `https://graph.facebook.com/v21.0/${process.env.META_PHONE_NUMBER_ID}?fields=display_phone_number,verified_name,quality_rating`;
    const res = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`,
      },
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const latencyMs = Date.now() - start;

    if (!res.ok) {
      return {
        key: "metaWhatsApp",
        status: "error",
        latencyMs,
        message: `Meta API HTTP ${res.status}: ${JSON.stringify(data)}`,
      };
    }

    return {
      key: "metaWhatsApp",
      status: "connected",
      latencyMs,
      message: `Connected (${String(data.display_phone_number ?? process.env.META_PHONE_NUMBER_ID)})`,
      details: data,
    };
  } catch (err) {
    return {
      key: "metaWhatsApp",
      status: "error",
      latencyMs: Date.now() - start,
      message:
        err instanceof Error ? err.message : "Meta WhatsApp test failed.",
    };
  }
}
