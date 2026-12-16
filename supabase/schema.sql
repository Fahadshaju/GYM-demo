-- GymPulse Multi-Tenant PostgreSQL + Supabase RLS Schema
-- Every gym's data is strictly isolated by gym_id. Unlimited members, no trial caps.

create extension if not exists "pgcrypto";

-- 1. Gyms (Tenants)
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id),
  owner_email text not null default 'owner@gympulse.in',
  name text not null,
  logo_url text,
  address text not null default '',
  upi_id text not null default '',
  opening_hours text not null default '5:30 AM - 10:00 PM',
  owner_phone text not null,
  owner_name text not null default 'Gym Owner',
  created_at timestamptz not null default now()
);

-- 2. Staff Members & Permissions
create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  user_id uuid references auth.users(id),
  name text not null,
  phone text not null,
  email text,
  role text not null default 'staff',
  permissions jsonb not null default '{"scanAttendance":true,"collectCash":true,"viewRevenue":false,"manageMembers":true,"editPlans":false}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Fee Plans (Monthly, Quarterly, Yearly, Custom)
create table if not exists public.fee_plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  name text not null,
  price_inr numeric(10,2) not null,
  duration_days int not null,
  is_custom boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Members (WhatsApp Phone OTP Sign-Up + One-Time Profile Onboarding)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  auth_user_id uuid references auth.users(id),
  full_name text not null,
  age int not null default 25,
  email text,
  phone text not null,
  photo_url text,
  plan_id uuid references public.fee_plans(id),
  plan_name text not null,
  fee_amount numeric(10,2) not null,
  amount_pending numeric(10,2) not null default 0,
  batch text not null default 'Morning',
  join_date date not null default current_date,
  due_date date not null,
  status text not null default 'active' check (status in ('active', 'due_soon', 'overdue', 'paused', 'expired')),
  qr_token text not null unique,
  payment_token text not null unique,
  whatsapp_consent boolean not null default true,
  profile_completed boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  unique (gym_id, phone)
);

-- 5. Attendance Logs (Permanent Wall QR / Staff Scan / Manual Correction)
create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  member_name text not null,
  checked_in_date date not null default current_date,
  checked_in_at timestamptz not null default now(),
  method text not null check (method in ('wall_qr', 'staff_scan', 'manual_correction')),
  gate_result text not null check (gate_result in ('green', 'amber', 'red')),
  correction_reason text,
  recorded_by text not null,
  unique (gym_id, member_id, checked_in_date)
);

-- 6. Payments & Verification Queue
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  member_name text not null,
  plan_name text not null,
  amount numeric(10,2) not null,
  mode text not null check (mode in ('UPI', 'Cash', 'Card')),
  upi_app text,
  utr text,
  status text not null default 'pending_verification' check (status in ('pending_verification', 'verified', 'rejected')),
  is_partial boolean not null default false,
  balance_after numeric(10,2) not null default 0,
  receipt_number text not null,
  paid_at timestamptz not null default now(),
  verified_at timestamptz
);

-- 7. Multilingual Reminder Templates (English, Hindi, Tamil)
create table if not exists public.reminder_templates (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  timing text not null check (timing in ('before_3d', 'on_due', 'after_due')),
  language text not null check (language in ('en', 'hi', 'ta')),
  body text not null,
  updated_at timestamptz not null default now(),
  unique (gym_id, timing, language)
);

-- 8. WhatsApp Inbound Replies & Owner Responses
create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  member_name text not null,
  member_phone text not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  body text not null,
  status text not null default 'unread' check (status in ('unread', 'replied', 'sent')),
  reply_text text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

-- 9. WhatsApp Broadcast History (Message to All)
create table if not exists public.whatsapp_broadcasts (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  title text not null,
  message text not null,
  audience text not null,
  recipient_count int not null default 0,
  simulated boolean not null default false,
  sent_at timestamptz not null default now()
);

-- Foreign key indexes for JOIN, CASCADE, and RLS performance
create index if not exists gyms_owner_user_id_idx on public.gyms (owner_user_id);
create index if not exists staff_members_gym_id_idx on public.staff_members (gym_id);
create index if not exists staff_members_user_id_idx on public.staff_members (user_id);
create index if not exists fee_plans_gym_id_idx on public.fee_plans (gym_id);
create index if not exists members_auth_user_id_idx on public.members (auth_user_id);
create index if not exists members_plan_id_idx on public.members (plan_id);
create index if not exists attendance_logs_member_id_idx on public.attendance_logs (member_id);
create index if not exists payments_gym_id_idx on public.payments (gym_id);
create index if not exists payments_member_id_idx on public.payments (member_id);
create index if not exists whatsapp_messages_gym_id_idx on public.whatsapp_messages (gym_id);
create index if not exists whatsapp_messages_member_id_idx on public.whatsapp_messages (member_id);
create index if not exists whatsapp_broadcasts_gym_id_idx on public.whatsapp_broadcasts (gym_id);

-- Enable Row Level Security across all tenant tables
alter table public.gyms enable row level security;
alter table public.staff_members enable row level security;
alter table public.fee_plans enable row level security;
alter table public.members enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.payments enable row level security;
alter table public.reminder_templates enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.whatsapp_broadcasts enable row level security;

create or replace function public.user_belongs_to_gym(target_gym_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.gyms g
    where g.id = target_gym_id and g.owner_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.staff_members s
    where s.gym_id = target_gym_id and s.user_id = (select auth.uid()) and s.active = true
  );
$$;

revoke execute on function public.user_belongs_to_gym(uuid) from public, anon;
grant execute on function public.user_belongs_to_gym(uuid) to authenticated;

create policy "gyms_owner_access" on public.gyms
  for all to authenticated
  using (owner_user_id = (select auth.uid()) or (select public.user_belongs_to_gym(id)))
  with check (owner_user_id = (select auth.uid()) or (select public.user_belongs_to_gym(id)));

create policy "staff_gym_isolation" on public.staff_members
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "plans_gym_isolation" on public.fee_plans
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "members_gym_isolation" on public.members
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)) or auth_user_id = (select auth.uid()))
  with check ((select public.user_belongs_to_gym(gym_id)) or auth_user_id = (select auth.uid()));

create policy "attendance_gym_isolation" on public.attendance_logs
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "payments_gym_isolation" on public.payments
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "templates_gym_isolation" on public.reminder_templates
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "wa_messages_gym_isolation" on public.whatsapp_messages
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));

create policy "wa_broadcasts_gym_isolation" on public.whatsapp_broadcasts
  for all to authenticated
  using ((select public.user_belongs_to_gym(gym_id)))
  with check ((select public.user_belongs_to_gym(gym_id)));
