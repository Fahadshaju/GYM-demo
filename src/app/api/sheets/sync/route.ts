import { NextResponse } from "next/server";
import { SheetTab, syncToSheets } from "@/lib/server/google-sheets";

export const runtime = "nodejs";

const VALID_TABS: SheetTab[] = [
  "Members",
  "Attendance",
  "Payments",
  "Broadcasts",
];

export async function POST(request: Request) {
  const timestamp = new Date().toISOString();
  try {
    const body = (await request.json().catch(() => ({}))) as {
      tab?: SheetTab;
      row?: Record<string, unknown>;
      rows?: Record<string, unknown>[];
    };

    const tab = VALID_TABS.includes(body.tab as SheetTab)
      ? (body.tab as SheetTab)
      : "Members";
    const rows = body.rows ?? (body.row ? [body.row] : []);

    const result = await syncToSheets({ tab, rows });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: true, simulated: true, timestamp });
  }
}
