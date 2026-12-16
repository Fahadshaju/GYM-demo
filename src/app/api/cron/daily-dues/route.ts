import { NextResponse } from "next/server";
import {
  isMetaWhatsAppConfigured,
  sendMetaWhatsAppText,
} from "@/lib/server/meta-whatsapp";
import { Member } from "@/types/gympulse";

export const runtime = "nodejs";

function diffDaysFromToday(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  return Math.ceil((due.getTime() - today.getTime()) / 86400000);
}

async function runCron(members: Member[]) {
  const timestamp = new Date().toISOString();
  const targets = members.filter((m) => {
    if (!m.whatsappConsent || m.status === "paused") return false;
    const diff = diffDaysFromToday(m.dueDate);
    return diff <= 3;
  });

  await Promise.all(
    targets.map((m) =>
      sendMetaWhatsAppText({
        to: m.phone,
        body: `Hi ${m.fullName}, your ${m.planName} fee (₹${
          m.amountPending > 0 ? m.amountPending : m.feeAmount
        }) is due on ${m.dueDate}. Please clear via UPI to keep QR attendance active.`,
      })
    )
  );

  return {
    ok: true,
    simulated: !isMetaWhatsAppConfigured(),
    remindersDispatched: targets.length,
    timestamp,
  };
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (secret && auth && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runCron([]));
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      members?: Member[];
    };
    return NextResponse.json(await runCron(body.members ?? []));
  } catch {
    return NextResponse.json({
      ok: true,
      simulated: true,
      remindersDispatched: 0,
      timestamp: new Date().toISOString(),
    });
  }
}
