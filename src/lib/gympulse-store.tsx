"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SEED_ATTENDANCE,
  SEED_BROADCASTS,
  SEED_GYM_PROFILE,
  SEED_MEMBERS,
  SEED_PAYMENTS,
  SEED_PLANS,
  SEED_STAFF,
  SEED_TEMPLATES,
  SEED_WHATSAPP_MESSAGES,
  computeStatusFromDueDate,
} from "@/lib/gympulse-seed";
import {
  isSupabaseConfigured,
  signOutSupabase,
  syncGymTableRow,
} from "@/lib/supabase";
import { isValidStudioWallQr } from "@/lib/wall-qr";
import {
  ApiConnectionDetail,
  ApiIntegrationStatus,
  AttendanceMethod,
  AttendanceRecord,
  AuthUser,
  BroadcastAudience,
  FeePlan,
  GateResult,
  GymProfile,
  Member,
  MemberStatus,
  PaymentMode,
  PaymentRecord,
  ReminderLanguage,
  ReminderTemplate,
  ReminderTiming,
  StaffMember,
  StaffPermissions,
  ThemeMode,
  UserRole,
  WhatsAppBroadcast,
  WhatsAppMessage,
} from "@/types/gympulse";

const STORAGE_KEY = "gympulse_store_v3";

interface GymPulsePersistedState {
  theme: ThemeMode;
  gym: GymProfile;
  plans: FeePlan[];
  staff: StaffMember[];
  members: Member[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  templates: ReminderTemplate[];
  whatsappMessages: WhatsAppMessage[];
  broadcasts: WhatsAppBroadcast[];
  user: AuthUser | null;
  setupCompleted: boolean;
}

export interface AddMemberInput {
  fullName: string;
  age?: number;
  email?: string;
  phone: string;
  photoUrl?: string;
  batch?: "Morning" | "Evening" | "PT";
  planId?: string;
  planName?: string;
  feeAmount?: number;
  joinDate?: string;
  dueDate?: string;
  status?: MemberStatus;
  whatsappConsent?: boolean;
  notes?: string;
}

export interface CheckInOutcome {
  ok: boolean;
  gateResult: GateResult;
  duplicate?: boolean;
  member?: Member;
  record?: AttendanceRecord;
  message: string;
}

interface GymPulseContextValue {
  isHydrated: boolean;
  isSupabaseReady: boolean;
  apiStatus: ApiIntegrationStatus;
  theme: ThemeMode;
  gym: GymProfile;
  plans: FeePlan[];
  staff: StaffMember[];
  members: Member[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  templates: ReminderTemplate[];
  whatsappMessages: WhatsAppMessage[];
  broadcasts: WhatsAppBroadcast[];
  user: AuthUser | null;
  setupCompleted: boolean;

  // Theme & Auth
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  loginWithVerifiedWhatsAppPhone: (rawPhone: string) => AuthUser;
  loginUser: (user: AuthUser) => void;
  switchRole: (role: UserRole) => void;
  logout: () => Promise<void>;
  testAllApiConnections: () => Promise<{
    ok: boolean;
    results: Record<string, ApiConnectionDetail>;
    timestamp: string;
  }>;
  completeMemberOnboarding: (input: {
    fullName: string;
    age: number;
    phone?: string;
    batch: "Morning" | "Evening" | "PT";
    whatsappConsent: boolean;
  }) => { ok: boolean; member?: Member; error?: string };
  updateGymProfile: (
    patch: Partial<GymProfile>,
    markSetupComplete?: boolean
  ) => void;

  // Members (Unlimited)
  addMember: (input: AddMemberInput) => {
    ok: boolean;
    member?: Member;
    error?: string;
  };
  bulkAddMembers: (inputs: AddMemberInput[]) => { added: number };
  updateMember: (
    memberId: string,
    patch: Partial<Omit<Member, "id" | "gymId">>
  ) => void;
  deleteMember: (memberId: string) => void;

  // Attendance (Permanent Wall QR + Staff Scan + Manual Correction)
  checkInMember: (
    memberIdOrQr: string,
    method: AttendanceMethod,
    options?: { recordedBy?: string }
  ) => CheckInOutcome;
  checkInViaWallQr: (memberId: string, scannedCode: string) => CheckInOutcome;
  addManualAttendanceCorrection: (input: {
    memberId: string;
    date: string;
    time: string;
    reason: string;
  }) => { ok: boolean; record?: AttendanceRecord; error?: string };

  // Fees & Plans
  addPlan: (input: {
    name: string;
    price: number;
    durationDays: number;
  }) => FeePlan;
  updatePlan: (
    planId: string,
    patch: Partial<Omit<FeePlan, "id" | "gymId">>
  ) => void;
  submitUpiClaim: (input: {
    paymentToken: string;
    amount: number;
    upiApp: "GPay" | "PhonePe" | "Paytm" | "BHIM";
    utr?: string;
  }) => { ok: boolean; payment?: PaymentRecord; error?: string };
  verifyPaymentClaim: (paymentId: string) => {
    ok: boolean;
    payment?: PaymentRecord;
  };
  rejectPaymentClaim: (paymentId: string) => void;
  recordDirectPayment: (input: {
    memberId: string;
    amount: number;
    mode: PaymentMode;
    planId?: string;
    utr?: string;
  }) => { ok: boolean; payment?: PaymentRecord; error?: string };

  // WhatsApp Reminders, Replies & Message to All
  updateReminderTemplate: (
    timing: ReminderTiming,
    language: ReminderLanguage,
    body: string
  ) => void;
  sendWhatsAppReminder: (
    memberId: string,
    timing: ReminderTiming,
    language: ReminderLanguage
  ) => Promise<{ ok: boolean; simulated?: boolean; error?: string }>;
  replyToWhatsAppMessage: (
    messageId: string,
    replyText: string
  ) => Promise<{ ok: boolean; simulated?: boolean }>;
  receiveSimulatedWhatsAppMessage: (memberId: string, body: string) => void;
  sendBroadcastToAll: (input: {
    title: string;
    message: string;
    audience: BroadcastAudience;
  }) => Promise<{ ok: boolean; broadcast: WhatsAppBroadcast; skippedOptOut: number }>;
  runDailyDuesCron: () => Promise<{
    ok: boolean;
    simulated: boolean;
    remindersDispatched: number;
    timestamp: string;
  }>;

  // Staff
  addStaffMember: (input: { name: string; phone: string }) => StaffMember;
  updateStaffPermissions: (
    staffId: string,
    patch: Partial<StaffPermissions>
  ) => void;
  toggleStaffActive: (staffId: string) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const GymPulseContext = createContext<GymPulseContextValue | null>(null);

function getInitialState(): GymPulsePersistedState {
  return {
    theme: "dark",
    gym: SEED_GYM_PROFILE,
    plans: SEED_PLANS,
    staff: SEED_STAFF,
    members: SEED_MEMBERS,
    attendance: SEED_ATTENDANCE,
    payments: SEED_PAYMENTS,
    templates: SEED_TEMPLATES,
    whatsappMessages: SEED_WHATSAPP_MESSAGES,
    broadcasts: SEED_BROADCASTS,
    user: {
      id: "owner-demo",
      email: SEED_GYM_PROFILE.ownerEmail,
      phone: SEED_GYM_PROFILE.ownerPhone,
      name: SEED_GYM_PROFILE.ownerName,
      role: "owner",
      profileCompleted: true,
    },
    setupCompleted: true,
  };
}

function addDaysIso(baseDate: string, days: number): string {
  const d = new Date(`${baseDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function formatTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
}

function postJsonFireAndForget(url: string, body: unknown) {
  void fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

export function GymPulseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<GymPulsePersistedState>(getInitialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiIntegrationStatus>({
    supabase: "simulation",
    metaWhatsApp: "simulation",
    whatsappWebhook: "simulation",
    googleSheets: "simulation",
    timestamp: "",
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GymPulsePersistedState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          plans: parsed.plans?.length ? parsed.plans : prev.plans,
          members: parsed.members?.length ? parsed.members : prev.members,
          templates: parsed.templates?.length ? parsed.templates : prev.templates,
          whatsappMessages:
            parsed.whatsappMessages ?? prev.whatsappMessages,
          broadcasts: parsed.broadcasts ?? prev.broadcasts,
        }));
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setIsHydrated(true);
    }

    fetch("/api/status")
      .then((r) => r.json())
      .then((data: ApiIntegrationStatus) => {
        if (data?.supabase) setApiStatus(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    document.documentElement.setAttribute("data-theme", state.theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, isHydrated]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setState((prev) => ({ ...prev, theme: mode }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const loginWithVerifiedWhatsAppPhone = useCallback(
    (rawPhone: string): AuthUser => {
      const s = stateRef.current;
      const digits = rawPhone.replace(/\D/g, "").slice(-10);
      const ownerDigits = (s.gym.ownerPhone || "").replace(/\D/g, "").slice(-10);

      const isOwner = Boolean(ownerDigits) && digits === ownerDigits;
      const matchedStaff = s.staff.find(
        (st) => st.active && st.phone.replace(/\D/g, "").slice(-10) === digits
      );
      const matchedMember = s.members.find(
        (m) => m.phone.replace(/\D/g, "").slice(-10) === digits
      );

      const role: UserRole = isOwner
        ? "owner"
        : matchedStaff
        ? "staff"
        : "member";

      const nextUser: AuthUser = {
        id:
          role === "owner"
            ? "owner-demo"
            : matchedStaff?.id ?? matchedMember?.id ?? `wa-${digits}`,
        email:
          role === "owner"
            ? s.gym.ownerEmail
            : matchedStaff?.email ?? matchedMember?.email,
        phone: digits,
        name:
          role === "owner"
            ? s.gym.ownerName
            : matchedStaff?.name ?? matchedMember?.fullName ?? "",
        role,
        profileCompleted:
          role !== "member" ? true : Boolean(matchedMember?.profileCompleted),
        photoUrl: matchedMember?.photoUrl,
        staffId: matchedStaff?.id,
        memberId: matchedMember?.id,
      };

      setState((prev) => ({ ...prev, user: nextUser }));
      return nextUser;
    },
    []
  );

  const testAllApiConnections = useCallback(async () => {
    const res = await fetch("/api/status/test", { method: "POST" });
    const data = (await res.json()) as {
      ok: boolean;
      results: Record<string, ApiConnectionDetail>;
      timestamp: string;
    };
    if (data?.results) {
      setApiStatus({
        supabase: data.results.supabase?.status ?? "simulation",
        metaWhatsApp: data.results.metaWhatsApp?.status ?? "simulation",
        whatsappWebhook: data.results.whatsappWebhook?.status ?? "simulation",
        googleSheets: data.results.googleSheets?.status ?? "simulation",
        timestamp: data.timestamp ?? new Date().toISOString(),
      });
    }
    return data;
  }, []);

  const loginUser = useCallback((user: AuthUser) => {
    setState((prev) => ({ ...prev, user }));
  }, []);

  const switchRole = useCallback((role: UserRole) => {
    const s = stateRef.current;
    if (role === "owner") {
      setState((prev) => ({
        ...prev,
        user: {
          id: "owner-demo",
          email: prev.gym.ownerEmail,
          phone: prev.gym.ownerPhone,
          name: prev.gym.ownerName,
          role: "owner",
          profileCompleted: true,
        },
      }));
    } else if (role === "staff") {
      const firstStaff = s.staff[0];
      setState((prev) => ({
        ...prev,
        user: {
          id: firstStaff?.id ?? "staff-1",
          email: firstStaff?.email ?? "desk@gympulse.in",
          phone: firstStaff?.phone ?? "9845022334",
          name: firstStaff?.name ?? "Kavya Nair",
          role: "staff",
          profileCompleted: true,
          staffId: firstStaff?.id,
        },
      }));
    } else {
      const firstMember = s.members[0];
      setState((prev) => ({
        ...prev,
        user: {
          id: firstMember?.id ?? "m-1",
          email: firstMember?.email ?? "aarav.sharma@gmail.com",
          phone: firstMember?.phone ?? "9820144120",
          name: firstMember?.fullName ?? "Aarav Sharma",
          role: "member",
          profileCompleted: Boolean(firstMember?.profileCompleted),
          memberId: firstMember?.id,
        },
      }));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutSupabase();
    setState((prev) => ({ ...prev, user: null }));
  }, []);

  const completeMemberOnboarding = useCallback(
    (input: {
      fullName: string;
      age: number;
      phone?: string;
      batch: "Morning" | "Evening" | "PT";
      whatsappConsent: boolean;
    }): { ok: boolean; member?: Member; error?: string } => {
      const s = stateRef.current;
      const currentUser = s.user;
      if (!currentUser) {
        return { ok: false, error: "Please verify your WhatsApp number first." };
      }

      const cleanName = input.fullName.trim();
      if (cleanName.length < 2) {
        return { ok: false, error: "Enter your full name." };
      }
      if (!Number.isFinite(input.age) || input.age < 14 || input.age > 85) {
        return { ok: false, error: "Age must be between 14 and 85." };
      }
      const digits = (input.phone || currentUser.phone || "")
        .replace(/\D/g, "")
        .slice(-10);
      if (!/^[6-9]\d{9}$/.test(digits)) {
        return { ok: false, error: "Enter a valid 10-digit WhatsApp number." };
      }

      const defaultPlan = s.plans.find((p) => p.active) ?? s.plans[0];
      const today = new Date().toISOString().split("T")[0];
      const dueDate = addDaysIso(today, defaultPlan?.durationDays ?? 30);
      const rand = Math.floor(2000 + Math.random() * 7999);
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 12);

      const newMember: Member = {
        id: currentUser.memberId ?? `m-${Date.now()}-${rand}`,
        gymId: s.gym.id,
        fullName: cleanName,
        age: Math.round(input.age),
        email: currentUser.email?.toLowerCase() ?? "",
        phone: digits,
        photoUrl: currentUser.photoUrl,
        batch: input.batch,
        planId: defaultPlan?.id ?? "plan-monthly",
        planName: defaultPlan?.name ?? "Monthly",
        feeAmount: defaultPlan?.price ?? 1500,
        amountPending: 0,
        joinDate: today,
        dueDate,
        status: computeStatusFromDueDate(dueDate),
        qrToken: `GP-QR-${rand}`,
        paymentToken: `pay-${slug || "member"}-${rand}`,
        whatsappConsent: input.whatsappConsent,
        profileCompleted: true,
      };

      setState((prev) => {
        const exists = prev.members.some((m) => m.id === newMember.id);
        return {
          ...prev,
          members: exists
            ? prev.members.map((m) => (m.id === newMember.id ? newMember : m))
            : [newMember, ...prev.members],
          user: {
            ...currentUser,
            name: cleanName,
            phone: digits,
            memberId: newMember.id,
            profileCompleted: true,
          },
        };
      });

      void syncGymTableRow(s.gym.id, "members", {
        id: newMember.id,
        full_name: newMember.fullName,
        age: newMember.age,
        email: newMember.email,
        phone: newMember.phone,
        plan_name: newMember.planName,
        fee_amount: newMember.feeAmount,
        due_date: newMember.dueDate,
        status: newMember.status,
        whatsapp_consent: newMember.whatsappConsent,
        profile_completed: true,
      });

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Members",
        row: newMember,
      });

      return { ok: true, member: newMember };
    },
    []
  );

  const updateGymProfile = useCallback(
    (patch: Partial<GymProfile>, markSetupComplete = false) => {
      setState((prev) => {
        const nextGym = { ...prev.gym, ...patch };
        void syncGymTableRow(nextGym.id, "gyms", {
          id: nextGym.id,
          name: nextGym.name,
          address: nextGym.address,
          upi_id: nextGym.upiId,
          opening_hours: nextGym.openingHours,
          owner_email: nextGym.ownerEmail,
        });
        return {
          ...prev,
          gym: nextGym,
          setupCompleted: markSetupComplete ? true : prev.setupCompleted,
        };
      });
    },
    []
  );

  const addMember = useCallback(
    (input: AddMemberInput): { ok: boolean; member?: Member; error?: string } => {
      const s = stateRef.current;
      const plan =
        s.plans.find((p) => p.id === input.planId) ??
        s.plans.find(
          (p) =>
            input.planName &&
            p.name.toLowerCase() === input.planName.trim().toLowerCase()
        ) ??
        s.plans[0];

      const today = new Date().toISOString().split("T")[0];
      const joinDate = input.joinDate || today;
      const dueDate =
        input.dueDate || addDaysIso(joinDate, plan?.durationDays ?? 30);
      const feeAmount = input.feeAmount ?? plan?.price ?? 1500;
      const status = input.status ?? computeStatusFromDueDate(dueDate);
      const randNum = Math.floor(2000 + Math.random() * 7999);
      const slug = input.fullName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 12);

      const newMember: Member = {
        id: `m-${Date.now()}-${randNum}`,
        gymId: s.gym.id,
        fullName: input.fullName.trim(),
        age: input.age ?? 26,
        email:
          input.email?.trim().toLowerCase() ||
          `${slug || "member"}${randNum}@gmail.com`,
        phone: input.phone.replace(/\D/g, "").slice(-10),
        photoUrl: input.photoUrl,
        batch: input.batch ?? "Morning",
        planId: plan?.id ?? "plan-monthly",
        planName: input.planName ?? plan?.name ?? "Monthly",
        feeAmount,
        amountPending:
          status === "overdue" || status === "due_soon" || status === "expired"
            ? feeAmount
            : 0,
        joinDate,
        dueDate,
        status,
        qrToken: `GP-QR-${randNum}`,
        paymentToken: `pay-${slug || "member"}-${randNum}`,
        whatsappConsent: input.whatsappConsent ?? true,
        profileCompleted: true,
        notes: input.notes,
      };

      setState((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
      }));

      void syncGymTableRow(s.gym.id, "members", {
        id: newMember.id,
        full_name: newMember.fullName,
        age: newMember.age,
        email: newMember.email,
        phone: newMember.phone,
        plan_name: newMember.planName,
        fee_amount: newMember.feeAmount,
        due_date: newMember.dueDate,
        status: newMember.status,
        whatsapp_consent: newMember.whatsappConsent,
        profile_completed: true,
      });

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Members",
        row: newMember,
      });

      return { ok: true, member: newMember };
    },
    []
  );

  const bulkAddMembers = useCallback(
    (inputs: AddMemberInput[]): { added: number } => {
      let added = 0;
      for (const item of inputs) {
        const res = addMember(item);
        if (res.ok) added += 1;
      }
      return { added };
    },
    [addMember]
  );

  const updateMember = useCallback(
    (memberId: string, patch: Partial<Omit<Member, "id" | "gymId">>) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => {
          if (m.id !== memberId) return m;
          const next = { ...m, ...patch };
          if (patch.dueDate && !patch.status) {
            next.status = computeStatusFromDueDate(patch.dueDate, m.status);
          }
          return next;
        }),
      }));
    },
    []
  );

  const deleteMember = useCallback((memberId: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
  }, []);

  const checkInMember = useCallback(
    (
      memberIdOrQr: string,
      method: AttendanceMethod,
      options?: { recordedBy?: string }
    ): CheckInOutcome => {
      const s = stateRef.current;
      const query = memberIdOrQr.trim().toLowerCase();
      const queryDigits = query.replace(/\D/g, "");
      const member = s.members.find(
        (m) =>
          m.id.toLowerCase() === query ||
          m.qrToken.toLowerCase() === query ||
          (queryDigits.length >= 10 && m.phone.endsWith(queryDigits.slice(-10)))
      );

      if (!member) {
        return {
          ok: false,
          gateResult: "red",
          message: "Member not found. Check QR code or phone number.",
        };
      }

      const today = new Date().toISOString().split("T")[0];
      const existingToday = s.attendance.find(
        (a) => a.memberId === member.id && a.date === today
      );
      if (existingToday) {
        return {
          ok: false,
          gateResult: "red",
          duplicate: true,
          member,
          message: `Duplicate check-in blocked: ${member.fullName} already checked in today at ${new Date(
            existingToday.checkedInAt
          ).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.`,
        };
      }

      if (
        member.status === "expired" ||
        member.status === "overdue" ||
        member.status === "paused"
      ) {
        const label =
          member.status === "paused"
            ? "Paused"
            : member.status === "expired"
            ? "Expired"
            : "Overdue";
        return {
          ok: false,
          gateResult: "red",
          member,
          message: `${label.toUpperCase()} — ${member.fullName} (₹${member.amountPending.toLocaleString(
            "en-IN"
          )} due). Entry blocked until renewed.`,
        };
      }

      const gateResult: GateResult =
        member.status === "due_soon" ? "amber" : "green";
      const record: AttendanceRecord = {
        id: `att-${Date.now()}`,
        gymId: s.gym.id,
        memberId: member.id,
        memberName: member.fullName,
        date: today,
        checkedInAt: new Date().toISOString(),
        method,
        gateResult,
        recordedBy: options?.recordedBy ?? s.user?.name ?? member.fullName,
      };

      setState((prev) => ({
        ...prev,
        attendance: [record, ...prev.attendance],
      }));

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Attendance",
        row: record,
      });

      return {
        ok: true,
        gateResult,
        member,
        record,
        message:
          gateResult === "amber"
            ? `DUE SOON — ${member.fullName} allowed in. Plan due on ${member.dueDate}.`
            : `ACTIVE — Welcome, ${member.fullName}! Checked in via Wall QR.`,
      };
    },
    []
  );

  const checkInViaWallQr = useCallback(
    (memberId: string, scannedCode: string): CheckInOutcome => {
      const s = stateRef.current;
      if (!isValidStudioWallQr(scannedCode, s.gym.id)) {
        return {
          ok: false,
          gateResult: "red",
          message: "Invalid Wall QR code. Please scan the GymPulse entrance poster.",
        };
      }
      return checkInMember(memberId, "wall_qr");
    },
    [checkInMember]
  );

  const addManualAttendanceCorrection = useCallback(
    (input: {
      memberId: string;
      date: string;
      time: string;
      reason: string;
    }): { ok: boolean; record?: AttendanceRecord; error?: string } => {
      const s = stateRef.current;
      const member = s.members.find((m) => m.id === input.memberId);
      if (!member) return { ok: false, error: "Select a valid member." };
      if (input.reason.trim().length < 4) {
        return {
          ok: false,
          error: "Enter a clear reason for manual correction (min 4 chars).",
        };
      }

      const iso = new Date(
        `${input.date}T${input.time || "07:00"}:00`
      ).toISOString();
      const record: AttendanceRecord = {
        id: `att-man-${Date.now()}`,
        gymId: s.gym.id,
        memberId: member.id,
        memberName: member.fullName,
        date: input.date,
        checkedInAt: iso,
        method: "manual_correction",
        gateResult:
          member.status === "due_soon"
            ? "amber"
            : member.status === "active"
            ? "green"
            : "red",
        correctionReason: input.reason.trim(),
        recordedBy: s.user?.name ?? s.gym.ownerName,
      };

      setState((prev) => ({
        ...prev,
        attendance: [
          record,
          ...prev.attendance.filter(
            (a) => !(a.memberId === member.id && a.date === input.date)
          ),
        ],
      }));

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Attendance",
        row: record,
      });

      return { ok: true, record };
    },
    []
  );

  const addPlan = useCallback(
    (input: { name: string; price: number; durationDays: number }): FeePlan => {
      const s = stateRef.current;
      const plan: FeePlan = {
        id: `plan-${Date.now()}`,
        gymId: s.gym.id,
        name: input.name.trim(),
        price: Number(input.price),
        durationDays: Number(input.durationDays),
        isCustom: true,
        active: true,
      };
      setState((prev) => ({ ...prev, plans: [...prev.plans, plan] }));
      return plan;
    },
    []
  );

  const updatePlan = useCallback(
    (planId: string, patch: Partial<Omit<FeePlan, "id" | "gymId">>) => {
      setState((prev) => ({
        ...prev,
        plans: prev.plans.map((p) =>
          p.id === planId ? { ...p, ...patch } : p
        ),
      }));
    },
    []
  );

  const submitUpiClaim = useCallback(
    (input: {
      paymentToken: string;
      amount: number;
      upiApp: "GPay" | "PhonePe" | "Paytm" | "BHIM";
      utr?: string;
    }): { ok: boolean; payment?: PaymentRecord; error?: string } => {
      const s = stateRef.current;
      const member = s.members.find(
        (m) => m.paymentToken === input.paymentToken
      );
      if (!member) return { ok: false, error: "Payment link not found." };
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: "Enter a valid payment amount." };
      }

      const targetDue =
        member.amountPending > 0 ? member.amountPending : member.feeAmount;
      const balanceAfter = Math.max(0, targetDue - input.amount);
      const payment: PaymentRecord = {
        id: `pay-claim-${Date.now()}`,
        gymId: s.gym.id,
        memberId: member.id,
        memberName: member.fullName,
        planName: member.planName,
        amount: input.amount,
        mode: "UPI",
        upiApp: input.upiApp,
        utr:
          input.utr?.trim() ||
          `UTR${Math.floor(100000000000 + Math.random() * 899999999999)}`,
        status: "pending_verification",
        isPartial: balanceAfter > 0,
        balanceAfter,
        receiptNumber: `GP-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 8999
        )}`,
        paidAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        payments: [payment, ...prev.payments],
      }));

      return { ok: true, payment };
    },
    []
  );

  const verifyPaymentClaim = useCallback(
    (paymentId: string): { ok: boolean; payment?: PaymentRecord } => {
      const s = stateRef.current;
      const claim = s.payments.find((p) => p.id === paymentId);
      if (!claim) return { ok: false };
      const member = s.members.find((m) => m.id === claim.memberId);
      const plan =
        s.plans.find((p) => p.id === member?.planId) ?? s.plans[0];

      const verifiedPayment: PaymentRecord = {
        ...claim,
        status: "verified",
        verifiedAt: new Date().toISOString(),
      };

      const today = new Date().toISOString().split("T")[0];

      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? verifiedPayment : p
        ),
        members: prev.members.map((m) => {
          if (m.id !== claim.memberId) return m;
          const remaining = Math.max(
            0,
            (m.amountPending > 0 ? m.amountPending : m.feeAmount) - claim.amount
          );
          const nextDue =
            remaining === 0
              ? addDaysIso(
                  m.dueDate > today ? m.dueDate : today,
                  plan?.durationDays ?? 30
                )
              : m.dueDate;
          return {
            ...m,
            amountPending: remaining,
            dueDate: nextDue,
            status:
              remaining === 0 ? computeStatusFromDueDate(nextDue) : m.status,
          };
        }),
      }));

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Payments",
        row: verifiedPayment,
      });

      if (member?.whatsappConsent) {
        postJsonFireAndForget("/api/whatsapp/send", {
          type: "receipt",
          to: member.phone,
          whatsappConsent: member.whatsappConsent,
          message: `Receipt ${verifiedPayment.receiptNumber}: Verified ₹${verifiedPayment.amount} (${verifiedPayment.mode}) at ${s.gym.name}. Balance: ₹${verifiedPayment.balanceAfter}.`,
        });
      }

      return { ok: true, payment: verifiedPayment };
    },
    []
  );

  const rejectPaymentClaim = useCallback((paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: "rejected" } : p
      ),
    }));
  }, []);

  const recordDirectPayment = useCallback(
    (input: {
      memberId: string;
      amount: number;
      mode: PaymentMode;
      planId?: string;
      utr?: string;
    }): { ok: boolean; payment?: PaymentRecord; error?: string } => {
      const s = stateRef.current;
      const member = s.members.find((m) => m.id === input.memberId);
      if (!member) return { ok: false, error: "Member not found." };
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: "Amount must be greater than zero." };
      }

      const plan =
        s.plans.find((p) => p.id === (input.planId ?? member.planId)) ??
        s.plans[0];
      const baseDue =
        member.amountPending > 0
          ? member.amountPending
          : plan?.price ?? member.feeAmount;
      const balanceAfter = Math.max(0, baseDue - input.amount);
      const today = new Date().toISOString().split("T")[0];
      const nextDue =
        balanceAfter === 0
          ? addDaysIso(
              member.dueDate > today ? member.dueDate : today,
              plan?.durationDays ?? 30
            )
          : member.dueDate;

      const payment: PaymentRecord = {
        id: `pay-dir-${Date.now()}`,
        gymId: s.gym.id,
        memberId: member.id,
        memberName: member.fullName,
        planName: plan?.name ?? member.planName,
        amount: input.amount,
        mode: input.mode,
        utr: input.utr,
        status: "verified",
        isPartial: balanceAfter > 0,
        balanceAfter,
        receiptNumber: `GP-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 8999
        )}`,
        paidAt: new Date().toISOString(),
        verifiedAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        payments: [payment, ...prev.payments],
        members: prev.members.map((m) =>
          m.id === member.id
            ? {
                ...m,
                planId: plan?.id ?? m.planId,
                planName: plan?.name ?? m.planName,
                feeAmount: plan?.price ?? m.feeAmount,
                amountPending: balanceAfter,
                dueDate: nextDue,
                status:
                  balanceAfter === 0
                    ? computeStatusFromDueDate(nextDue)
                    : m.status,
              }
            : m
        ),
      }));

      postJsonFireAndForget("/api/sheets/sync", {
        tab: "Payments",
        row: payment,
      });

      if (member.whatsappConsent) {
        postJsonFireAndForget("/api/whatsapp/send", {
          type: "receipt",
          to: member.phone,
          whatsappConsent: member.whatsappConsent,
          message: `Receipt ${payment.receiptNumber}: Received ₹${payment.amount} via ${payment.mode} at ${s.gym.name}.`,
        });
      }

      return { ok: true, payment };
    },
    []
  );

  const updateReminderTemplate = useCallback(
    (timing: ReminderTiming, language: ReminderLanguage, body: string) => {
      setState((prev) => ({
        ...prev,
        templates: prev.templates.map((t) =>
          t.timing === timing && t.language === language
            ? { ...t, body, updatedAt: new Date().toISOString() }
            : t
        ),
      }));
    },
    []
  );

  const sendWhatsAppReminder = useCallback(
    async (
      memberId: string,
      timing: ReminderTiming,
      language: ReminderLanguage
    ): Promise<{ ok: boolean; simulated?: boolean; error?: string }> => {
      const s = stateRef.current;
      const member = s.members.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: "Member not found." };
      if (!member.whatsappConsent) {
        return {
          ok: false,
          error: `${member.fullName} has opted out of WhatsApp messages.`,
        };
      }

      const tpl =
        s.templates.find(
          (t) => t.timing === timing && t.language === language
        ) ?? s.templates[0];
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : "https://gympulse.in";
      const payLink = `${origin}/pay/${member.paymentToken}`;
      const message = formatTemplate(tpl.body, {
        name: member.fullName,
        plan: member.planName,
        amount: String(
          member.amountPending > 0 ? member.amountPending : member.feeAmount
        ),
        dueDate: member.dueDate,
        gymName: s.gym.name,
        payLink,
      });

      const res = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reminder",
          to: member.phone,
          whatsappConsent: member.whatsappConsent,
          message,
        }),
      })
        .then((r) => r.json())
        .catch(() => ({ ok: true, simulated: true }));

      return { ok: Boolean(res.ok), simulated: Boolean(res.simulated) };
    },
    []
  );

  const replyToWhatsAppMessage = useCallback(
    async (
      messageId: string,
      replyText: string
    ): Promise<{ ok: boolean; simulated?: boolean }> => {
      const s = stateRef.current;
      const msg = s.whatsappMessages.find((m) => m.id === messageId);
      if (!msg || !replyText.trim()) return { ok: false };

      const res = await fetch("/api/whatsapp/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: msg.memberPhone,
          replyText: replyText.trim(),
        }),
      })
        .then((r) => r.json())
        .catch(() => ({ ok: true, simulated: true }));

      setState((prev) => ({
        ...prev,
        whatsappMessages: prev.whatsappMessages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: "replied",
                replyText: replyText.trim(),
                repliedAt: new Date().toISOString(),
              }
            : m
        ),
      }));

      return { ok: Boolean(res.ok), simulated: Boolean(res.simulated) };
    },
    []
  );

  const receiveSimulatedWhatsAppMessage = useCallback(
    (memberId: string, body: string) => {
      const s = stateRef.current;
      const member = s.members.find((m) => m.id === memberId) ?? s.members[0];
      if (!member || !body.trim()) return;

      const msg: WhatsAppMessage = {
        id: `wa-${Date.now()}`,
        gymId: s.gym.id,
        memberId: member.id,
        memberName: member.fullName,
        memberPhone: member.phone,
        direction: "inbound",
        body: body.trim(),
        status: "unread",
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        whatsappMessages: [msg, ...prev.whatsappMessages],
      }));
    },
    []
  );

  const sendBroadcastToAll = useCallback(
    async (input: {
      title: string;
      message: string;
      audience: BroadcastAudience;
    }): Promise<{
      ok: boolean;
      broadcast: WhatsAppBroadcast;
      skippedOptOut: number;
    }> => {
      const s = stateRef.current;
      const matching = s.members.filter((m) => {
        if (input.audience === "all") return true;
        if (input.audience === "active") return m.status === "active";
        if (input.audience === "overdue_due") {
          return m.status === "overdue" || m.status === "due_soon";
        }
        return m.batch === input.audience;
      });

      const res = await fetch("/api/whatsapp/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: input.title,
          message: input.message,
          audience: input.audience,
          recipients: matching.map((m) => ({
            name: m.fullName,
            phone: m.phone,
            whatsappConsent: m.whatsappConsent,
          })),
        }),
      })
        .then((r) => r.json())
        .catch(() => ({
          ok: true,
          simulated: true,
          sentCount: matching.filter((m) => m.whatsappConsent).length,
          skippedOptOut: matching.filter((m) => !m.whatsappConsent).length,
        }));

      const broadcast: WhatsAppBroadcast = {
        id: `bc-${Date.now()}`,
        gymId: s.gym.id,
        title: input.title.trim(),
        message: input.message.trim(),
        audience: input.audience,
        recipientCount:
          res.sentCount ?? matching.filter((m) => m.whatsappConsent).length,
        simulated: Boolean(res.simulated),
        sentAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        broadcasts: [broadcast, ...prev.broadcasts],
      }));

      return {
        ok: Boolean(res.ok),
        broadcast,
        skippedOptOut: res.skippedOptOut ?? 0,
      };
    },
    []
  );

  const runDailyDuesCron = useCallback(async () => {
    const res = await fetch("/api/cron/daily-dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ members: stateRef.current.members }),
    })
      .then((r) => r.json())
      .catch(() => ({
        ok: true,
        simulated: true,
        remindersDispatched: 0,
        timestamp: new Date().toISOString(),
      }));
    return res;
  }, []);

  const addStaffMember = useCallback(
    (input: { name: string; phone: string }): StaffMember => {
      const s = stateRef.current;
      const staffMember: StaffMember = {
        id: `staff-${Date.now()}`,
        gymId: s.gym.id,
        name: input.name.trim(),
        phone: input.phone.replace(/\D/g, "").slice(-10),
        active: true,
        permissions: {
          scanAttendance: true,
          collectCash: true,
          viewRevenue: false,
          manageMembers: true,
          editPlans: false,
        },
      };
      setState((prev) => ({ ...prev, staff: [...prev.staff, staffMember] }));
      return staffMember;
    },
    []
  );

  const updateStaffPermissions = useCallback(
    (staffId: string, patch: Partial<StaffPermissions>) => {
      setState((prev) => ({
        ...prev,
        staff: prev.staff.map((st) =>
          st.id === staffId
            ? { ...st, permissions: { ...st.permissions, ...patch } }
            : st
        ),
      }));
    },
    []
  );

  const toggleStaffActive = useCallback((staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((st) =>
        st.id === staffId ? { ...st, active: !st.active } : st
      ),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(getInitialState());
  }, []);

  const value = useMemo<GymPulseContextValue>(
    () => ({
      isHydrated,
      isSupabaseReady: isSupabaseConfigured,
      apiStatus,
      theme: state.theme,
      gym: state.gym,
      plans: state.plans,
      staff: state.staff,
      members: state.members,
      attendance: state.attendance,
      payments: state.payments,
      templates: state.templates,
      whatsappMessages: state.whatsappMessages,
      broadcasts: state.broadcasts,
      user: state.user,
      setupCompleted: state.setupCompleted,
      toggleTheme,
      setTheme,
      loginWithVerifiedWhatsAppPhone,
      loginUser,
      switchRole,
      logout,
      testAllApiConnections,
      completeMemberOnboarding,
      updateGymProfile,
      addMember,
      bulkAddMembers,
      updateMember,
      deleteMember,
      checkInMember,
      checkInViaWallQr,
      addManualAttendanceCorrection,
      addPlan,
      updatePlan,
      submitUpiClaim,
      verifyPaymentClaim,
      rejectPaymentClaim,
      recordDirectPayment,
      updateReminderTemplate,
      sendWhatsAppReminder,
      replyToWhatsAppMessage,
      receiveSimulatedWhatsAppMessage,
      sendBroadcastToAll,
      runDailyDuesCron,
      addStaffMember,
      updateStaffPermissions,
      toggleStaffActive,
      resetDemoData,
    }),
    [
      isHydrated,
      apiStatus,
      state,
      toggleTheme,
      setTheme,
      loginWithVerifiedWhatsAppPhone,
      loginUser,
      switchRole,
      logout,
      testAllApiConnections,
      completeMemberOnboarding,
      updateGymProfile,
      addMember,
      bulkAddMembers,
      updateMember,
      deleteMember,
      checkInMember,
      checkInViaWallQr,
      addManualAttendanceCorrection,
      addPlan,
      updatePlan,
      submitUpiClaim,
      verifyPaymentClaim,
      rejectPaymentClaim,
      recordDirectPayment,
      updateReminderTemplate,
      sendWhatsAppReminder,
      replyToWhatsAppMessage,
      receiveSimulatedWhatsAppMessage,
      sendBroadcastToAll,
      runDailyDuesCron,
      addStaffMember,
      updateStaffPermissions,
      toggleStaffActive,
      resetDemoData,
    ]
  );

  return (
    <GymPulseContext.Provider value={value}>
      {children}
    </GymPulseContext.Provider>
  );
}

export function useGymPulse(): GymPulseContextValue {
  const ctx = useContext(GymPulseContext);
  if (!ctx) {
    throw new Error("useGymPulse must be used within GymPulseProvider");
  }
  return ctx;
}
