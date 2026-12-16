import { SupabaseClient, createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl!, supabaseAnonKey!);
  }
  return cachedClient;
}

export function formatIndianPhoneE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let ten = digits;
  if (digits.length === 12 && digits.startsWith("91")) {
    ten = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    ten = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return `+91${ten}`;
}

export async function signOutSupabase() {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.auth.signOut();
  } catch {
    // Ignore signOut errors
  }
}

export async function requestPhoneOtp(phone: string): Promise<{
  ok: boolean;
  simulated: boolean;
  error?: string;
}> {
  const e164 = formatIndianPhoneE164(phone);
  if (!e164) {
    return {
      ok: false,
      simulated: true,
      error: "Enter a valid 10-digit Indian WhatsApp number.",
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return { ok: true, simulated: true };
  }

  const { error } = await client.auth.signInWithOtp({ phone: e164 });
  if (error) {
    return { ok: false, simulated: false, error: error.message };
  }
  return { ok: true, simulated: false };
}

export async function verifyPhoneOtp(
  phone: string,
  otp: string
): Promise<{ ok: boolean; simulated: boolean; uid?: string; error?: string }> {
  const e164 = formatIndianPhoneE164(phone);
  if (!e164) {
    return { ok: false, simulated: true, error: "Invalid mobile number." };
  }

  const client = getSupabaseClient();
  if (!client) {
    if (otp.trim() === "123456") {
      return { ok: true, simulated: true, uid: `demo-${e164}` };
    }
    return {
      ok: false,
      simulated: true,
      error: "Invalid OTP. Use demo OTP 123456.",
    };
  }

  const { data, error } = await client.auth.verifyOtp({
    phone: e164,
    token: otp.trim(),
    type: "sms",
  });
  if (error) {
    return { ok: false, simulated: false, error: error.message };
  }
  return { ok: true, simulated: false, uid: data.user?.id };
}

export async function syncGymTableRow(
  gymId: string,
  table: string,
  payload: Record<string, unknown>
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from(table).upsert({ ...payload, gym_id: gymId });
  } catch {
    // Graceful local-first fallback
  }
}

export async function loadGymFromSupabase(gymId: string): Promise<{
  membersCount: number;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { count } = await client
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId);
    return { membersCount: count ?? 0 };
  } catch {
    return null;
  }
}
