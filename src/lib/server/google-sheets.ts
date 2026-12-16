import { google } from "googleapis";

export type SheetTab = "Members" | "Attendance" | "Payments" | "Broadcasts";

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
    const auth = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    const values = input.rows.map((r) => mapRow(input.tab, r));

    if (values.length > 0) {
      await sheets.spreadsheets.values.append({
        spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID!,
        range: `${input.tab}!A1`,
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values },
      });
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
    const auth = new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const sheets = google.sheets({ version: "v4", auth });
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID!,
      fields: "properties.title,sheets.properties.title",
    });

    const latencyMs = Date.now() - start;
    const sheetTitles =
      meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) ?? [];

    return {
      key: "googleSheets",
      status: "connected",
      latencyMs,
      message: `Connected to "${meta.data.properties?.title ?? "Spreadsheet"}" (${sheetTitles.length} tabs).`,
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
