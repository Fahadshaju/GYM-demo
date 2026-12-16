export type UserRole = "owner" | "staff" | "member";

export type ThemeMode = "dark" | "light";

export type MemberStatus =
  | "active"
  | "due_soon"
  | "overdue"
  | "paused"
  | "expired";

export type ReminderLanguage = "en" | "hi" | "ta";

export type ReminderTiming = "before_3d" | "on_due" | "after_due";

export type AttendanceMethod =
  | "wall_qr"
  | "staff_scan"
  | "manual_correction";

export type GateResult = "green" | "amber" | "red";

export type PaymentMode = "UPI" | "Cash" | "Card";

export type PaymentStatus = "pending_verification" | "verified" | "rejected";

export interface GymProfile {
  id: string;
  name: string;
  logoUrl?: string;
  address: string;
  upiId: string;
  openingHours: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail?: string;
}

export interface StaffPermissions {
  scanAttendance: boolean;
  collectCash: boolean;
  viewRevenue: boolean;
  manageMembers: boolean;
  editPlans: boolean;
}

export interface StaffMember {
  id: string;
  gymId: string;
  name: string;
  phone: string;
  email?: string;
  active: boolean;
  permissions: StaffPermissions;
}

export interface FeePlan {
  id: string;
  gymId: string;
  name: string;
  price: number;
  durationDays: number;
  isCustom: boolean;
  active: boolean;
}

export interface Member {
  id: string;
  gymId: string;
  fullName: string;
  age: number;
  email?: string;
  phone: string;
  photoUrl?: string;
  batch: "Morning" | "Evening" | "PT";
  planId: string;
  planName: string;
  feeAmount: number;
  amountPending: number;
  joinDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: MemberStatus;
  qrToken: string;
  paymentToken: string;
  whatsappConsent: boolean;
  profileCompleted: boolean;
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  date: string; // YYYY-MM-DD
  checkedInAt: string; // ISO
  method: AttendanceMethod;
  gateResult: GateResult;
  correctionReason?: string;
  recordedBy: string;
}

export interface PaymentRecord {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  planName: string;
  amount: number;
  mode: PaymentMode;
  upiApp?: "GPay" | "PhonePe" | "Paytm" | "BHIM";
  utr?: string;
  status: PaymentStatus;
  isPartial: boolean;
  balanceAfter: number;
  receiptNumber: string;
  paidAt: string; // ISO
  verifiedAt?: string;
}

export interface ReminderTemplate {
  id: string;
  gymId: string;
  timing: ReminderTiming;
  language: ReminderLanguage;
  body: string;
  updatedAt: string;
}

export interface WhatsAppMessage {
  id: string;
  gymId: string;
  memberId?: string;
  memberName: string;
  memberPhone: string;
  direction: "inbound" | "outbound";
  body: string;
  status: "unread" | "replied" | "sent";
  replyText?: string;
  repliedAt?: string;
  createdAt: string;
}

export type BroadcastAudience =
  | "all"
  | "active"
  | "overdue_due"
  | "Morning"
  | "Evening"
  | "PT";

export interface WhatsAppBroadcast {
  id: string;
  gymId: string;
  title: string;
  message: string;
  audience: BroadcastAudience;
  recipientCount: number;
  simulated: boolean;
  sentAt: string;
}

export interface AuthUser {
  id: string;
  email?: string;
  phone: string;
  name: string;
  role: UserRole;
  profileCompleted: boolean;
  photoUrl?: string;
  staffId?: string;
  memberId?: string;
}

export interface ApiConnectionDetail {
  key: "supabase" | "metaWhatsApp" | "whatsappWebhook" | "googleSheets";
  status: "connected" | "simulation" | "error";
  message: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}

export interface ApiIntegrationStatus {
  supabase: "connected" | "simulation" | "error";
  metaWhatsApp: "connected" | "simulation" | "error";
  whatsappWebhook: "connected" | "simulation" | "error";
  googleSheets: "connected" | "simulation" | "error";
  timestamp: string;
}
