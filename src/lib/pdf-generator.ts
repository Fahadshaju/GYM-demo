import {
  AttendanceRecord,
  GymProfile,
  Member,
  PaymentRecord,
} from "@/types/gympulse";

export async function downloadPaymentReceiptPdf(
  gym: GymProfile,
  member: Member | undefined,
  payment: PaymentRecord
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a5" });

  doc.setFillColor(14, 17, 22);
  doc.rect(0, 0, 420, 84, "F");

  doc.setTextColor(200, 255, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("GYMPULSE RECEIPT", 24, 38);

  doc.setTextColor(240, 244, 248);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(gym.name, 24, 56);
  doc.text(`UPI: ${gym.upiId}`, 24, 70);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Receipt #: ${payment.receiptNumber}`, 24, 118);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const rows: [string, string][] = [
    ["Member Name", payment.memberName],
    ["Phone", member?.phone ? `+91 ${member.phone}` : "—"],
    ["Plan", payment.planName],
    ["Amount Paid", `INR ${payment.amount.toLocaleString("en-IN")}`],
    ["Payment Mode", `${payment.mode}${payment.upiApp ? ` (${payment.upiApp})` : ""}`],
    ["UTR / Ref", payment.utr ?? "Cash / Counter"],
    [
      "Balance Pending",
      `INR ${payment.balanceAfter.toLocaleString("en-IN")}${
        payment.isPartial ? " (Part Payment)" : ""
      }`,
    ],
    [
      "Verified At",
      new Date(payment.verifiedAt ?? payment.paidAt).toLocaleString("en-IN"),
    ],
    ["Next Due Date", member?.dueDate ?? "—"],
  ];

  let y = 148;
  for (const [label, value] of rows) {
    doc.setFont("helvetica", "bold");
    doc.text(label, 24, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 150, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(24, y + 6, 396, y + 6);
    y += 24;
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(gym.address, 24, y + 20);
  doc.text("Thank you for training with us!", 24, y + 36);

  doc.save(`${payment.receiptNumber}-${payment.memberName.replace(/\s+/g, "-")}.pdf`);
}

export async function downloadAttendanceRegisterPdf(
  gym: GymProfile,
  members: Member[],
  records: AttendanceRecord[],
  monthLabel: string
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });

  doc.setFillColor(14, 17, 22);
  doc.rect(0, 0, 842, 64, "F");
  doc.setTextColor(200, 255, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(`${gym.name} — Attendance Register (${monthLabel})`, 24, 38);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);

  let y = 92;
  doc.setFont("helvetica", "bold");
  doc.text("Member", 24, y);
  doc.text("Phone", 190, y);
  doc.text("Plan", 310, y);
  doc.text("Status", 420, y);
  doc.text("Check-ins", 520, y);
  doc.text("Last Check-in", 610, y);
  doc.line(24, y + 5, 810, y + 5);

  y += 22;
  doc.setFont("helvetica", "normal");

  for (const m of members) {
    if (y > 550) {
      doc.addPage();
      y = 48;
    }
    const mLogs = records.filter((r) => r.memberId === m.id);
    const last = mLogs[0]?.date ?? "Never";
    doc.text(m.fullName, 24, y);
    doc.text(`+91 ${m.phone}`, 190, y);
    doc.text(m.planName, 310, y);
    doc.text(m.status, 420, y);
    doc.text(String(mLogs.length), 520, y);
    doc.text(last, 610, y);
    y += 20;
  }

  doc.save(`gympulse-attendance-${monthLabel.replace(/\s+/g, "-")}.pdf`);
}
