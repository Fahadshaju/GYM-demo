import crypto from "node:crypto";

export type SheetTab = "Members" | "Attendance" | "Payments" | "Broadcasts";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY &&
      process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  );
}

function mapRow(tab: SheetTab, row: Record<string, unknown>): string[] {
  switch (tab) {
    case "Members":
      return [
        String(row.id ?? ""),
        String(row.fullName ?? ""),
        String(row.age ?? ""),
        String(row.email ?? ""),
        String(row.phone ?? ""),
        String(row.planName ?? ""),
        String(row.batch ?? ""),
        String(row.dueDate ?? ""),
        String(row.status ?? ""),
      ];
    case "Attendance":
      return [
        String(row.id ?? ""),
        String(row.memberName ?? ""),
        String(row.date ?? ""),
        String(row.checkedInAt ?? ""),
        String(row.method ?? ""),
        String(row.gateResult ?? ""),
        String(row.recordedBy ?? ""),
      ];
    case "Payments":
      return [
        String(row.id ?? ""),
        String(row.receiptNumber ?? ""),
        String(row.memberName ?? ""),
        String(row.planName ?? ""),
        String(row.amount ?? ""),
        String(row.mode ?? ""),
        String(row.utr ?? ""),
        String(row.status ?? ""),
        String(row.paidAt ?? ""),
      ];
    case "Broadcasts":
      return [
        String(row.id ?? ""),
        String(row.title ?? ""),
        String(row.audience ?? ""),
        String(row.recipientCount ?? 0),
        String(row.sentAt ?? ""),
      ];
  }
}

function encodeBase64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

async function getGoogleAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const nowSec = Math.floor(Date.now() / 1000);

  const header = encodeBase64Url({ alg: "RS256", typ: "JWT" });
  const payload = encodeBase64Url({
    iss: email,
    scope: SHEETS_SCOPE,
    aud: OAUTH_TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600,
  });

  const signingInput = `${header}.${payload}`;
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(signingInput)
    .sign(privateKey, "base64url");
  const jwt = `${signingInput}.${signature}`;

  const tokenRes = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const tokenData = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
    error?: string;
  };
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description ||
        tokenData.error ||
        `Google OAuth token exchange failed (${tokenRes.status}).`
    );
  }

  return tokenData.access_token;
}

export async function syncToSheets(input: {
  tab: SheetTab;
  rows: Record<string, unknown>[];
}) {
  const timestamp = new Date().toISOString();
  if (!isGoogleSheetsConfigured()) {
    return {
      ok: true,
      simulated: true,
      tab: input.tab,
      count: input.rows.length,
      timestamp,
    };
  }

  try {
    const values = input.rows.map((r) => mapRow(input.tab, r));

    if (values.length > 0) {
      const accessToken = await getGoogleAccessToken();
      const spreadsheetId = encodeURIComponent(
        process.env.GOOGLE_SHEETS_SPREADSHEET_ID!
      );
      const range = encodeURIComponent(`${input.tab}!A1`);
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ values }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        throw new Error(
          errBody.error?.message || `Google Sheets append failed (${res.status}).`
        );
      }
    }

    return {
      ok: true,
      simulated: false,
      tab: input.tab,
      count: values.length,
      timestamp,
    };
  } catch (err) {
    return {
      ok: false,
      simulated: false,
      tab: input.tab,
      error: err instanceof Error ? err.message : "Sheets sync error",
      timestamp,
    };
  }
}

export async function testGoogleSheetsConnection(): Promise<{
  key: "googleSheets";
  status: "connected" | "simulation" | "error";
  message: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}> {
  if (!isGoogleSheetsConfigured()) {
    return {
      key: "googleSheets",
      status: "simulation",
      message:
        "Google Service Account / Spreadsheet ID not set — Sheets sync running in simulation mode.",
    };
  }

  const start = Date.now();
  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = encodeURIComponent(
      process.env.GOOGLE_SHEETS_SPREADSHEET_ID!
    );
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties.title,sheets.properties.title`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const meta = (await res.json().catch(() => ({}))) as {
      properties?: { title?: string };
      sheets?: Array<{ properties?: { title?: string } }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      throw new Error(
        meta.error?.message || `Google Sheets API error (${res.status}).`
      );
    }

    const latencyMs = Date.now() - start;
    const sheetTitles =
      meta.sheets?.map((s) => s.properties?.title).filter(Boolean) ?? [];

    return {
      key: "googleSheets",
      status: "connected",
      latencyMs,
      message: `Connected to "${meta.properties?.title ?? "Spreadsheet"}" (${sheetTitles.length} tabs).`,
      details: { sheetTitles },
    };
  } catch (err) {
    return {
      key: "googleSheets",
      status: "error",
      latencyMs: Date.now() - start,
      message:
        err instanceof Error ? err.message : "Google Sheets test failed.",
    };
  }
}
