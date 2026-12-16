import { createClient } from "@supabase/supabase-js";

export interface ApiConnectionTestResult {
  key: "supabase" | "metaWhatsApp" | "whatsappWebhook" | "googleSheets";
  status: "connected" | "simulation" | "error";
  message: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export async function testSupabaseConnection(): Promise<ApiConnectionTestResult> {
  if (!isSupabaseServerConfigured()) {
    return {
      key: "supabase",
      status: "simulation",
      message:
        "Supabase URL / Key not set in .env.local — running in localStorage + RLS schema ready mode.",
    };
  }

  const start = Date.now();
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error, count } = await client
      .from("gyms")
      .select("id", { count: "exact", head: true });

    const latencyMs = Date.now() - start;
    if (error) {
      return {
        key: "supabase",
        status: "error",
        latencyMs,
        message: `Connected to Supabase, but schema check failed: ${error.message}`,
      };
    }

    return {
      key: "supabase",
      status: "connected",
      latencyMs,
      message: "Live Postgres RLS connection verified.",
      details: { gymsCount: count ?? 0 },
    };
  } catch (err) {
    return {
      key: "supabase",
      status: "error",
      latencyMs: Date.now() - start,
      message:
        err instanceof Error ? err.message : "Supabase connection failed.",
    };
  }
}
