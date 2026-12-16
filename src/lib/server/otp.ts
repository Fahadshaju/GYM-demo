import crypto from "node:crypto";
import { isMetaWhatsAppConfigured } from "./meta-whatsapp";

const DEFAULT_DEV_SECRET = "gympulse-dev-otp-secret-change-in-prod";
const OTP_TTL_MS = 5 * 60 * 1000;

function getSecret(): string {
  return process.env.OTP_SECRET || DEFAULT_DEV_SECRET;
}

export function normalizeIndianPhone10(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone10(phone10: string): boolean {
  return /^[6-9]\d{9}$/.test(phone10);
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createOtpChallenge(rawPhone: string): {
  phone: string;
  otp: string;
  token: string;
  expiresAt: number;
  simulated: boolean;
} {
  const phone = normalizeIndianPhone10(rawPhone);
  const simulated = !isMetaWhatsAppConfigured();
  const otp = simulated
    ? "123456"
    : String(crypto.randomInt(100000, 999999));
  const expiresAt = Date.now() + OTP_TTL_MS;

  const payload = {
    phone,
    otpHash: sha256(`${phone}:${otp}`),
    exp: expiresAt,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(encoded);
  return {
    phone,
    otp,
    token: `${encoded}.${sig}`,
    expiresAt,
    simulated,
  };
}

export function verifyOtpChallenge(
  rawPhone: string,
  rawOtp: string,
  token: string
): { valid: boolean; phone: string; reason?: string } {
  const phone = normalizeIndianPhone10(rawPhone);
  const otp = String(rawOtp || "").replace(/\D/g, "");

  if (!isValidIndianPhone10(phone)) {
    return { valid: false, phone, reason: "Enter a valid 10-digit WhatsApp number." };
  }
  if (otp.length !== 6) {
    return { valid: false, phone, reason: "Enter the 6-digit OTP code." };
  }
  if (!token || !token.includes(".")) {
    return { valid: false, phone, reason: "Request a fresh OTP first." };
  }

  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) {
    return { valid: false, phone, reason: "Invalid OTP token." };
  }

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { valid: false, phone, reason: "OTP signature verification failed." };
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { phone?: string; otpHash?: string; exp?: number };

    if (!decoded.exp || Date.now() > decoded.exp) {
      return { valid: false, phone, reason: "OTP expired. Please resend code." };
    }
    if (decoded.phone !== phone) {
      return { valid: false, phone, reason: "Phone number does not match OTP." };
    }
    const candidateHash = sha256(`${phone}:${otp}`);
    if (decoded.otpHash !== candidateHash) {
      return { valid: false, phone, reason: "Incorrect 6-digit OTP." };
    }
    return { valid: true, phone };
  } catch {
    return { valid: false, phone, reason: "Malformed OTP token." };
  }
}
