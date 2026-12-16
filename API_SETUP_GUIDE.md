# GymPulse Live API Setup Guide

GymPulse runs in **Zero-Config Simulation Mode** out of the box when `.env.local` keys are empty. Fill in the keys below in `.env.local` and run **"Test Live API Connections"** inside `/more` -> **Live API Connections & Setup** to switch any integration to live production mode.

---

## 1. Supabase Auth & Postgres DB (RLS)
1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the full contents of `supabase/schema.sql`. This creates all 9 multi-tenant tables (`gyms`, `staff_members`, `fee_plans`, `members`, `attendance_logs`, `payments`, `reminder_templates`, `whatsapp_messages`, `whatsapp_broadcasts`) with strict Row-Level Security (`gym_id` tenant isolation and `unique (gym_id, phone)`).
3. Copy **Project URL**, **anon public key**, and **service_role key** from **Settings -> API** into `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```

---

## 2. Meta WhatsApp Business Cloud API v21.0
Powers WhatsApp OTP login/sign-up (`/api/auth/send-otp`, `/api/auth/verify-otp`), fee reminders (`/api/whatsapp/send`), Mass Broadcasts (`/api/whatsapp/broadcast`), and Direct Owner Replies (`/api/whatsapp/reply`).
1. Create a Meta Developer app at [developers.facebook.com](https://developers.facebook.com) and add the **WhatsApp** product.
2. Under **WhatsApp -> API Setup**, copy your **Phone Number ID** and generate a permanent **System User Access Token** (with `whatsapp_business_messaging` permission).
3. Add them to `.env.local`:
   ```env
   META_PHONE_NUMBER_ID=123456789012345
   META_ACCESS_TOKEN=EAAG...
   OTP_SECRET=replace-with-a-random-32-char-secret
   ```
   > **Simulation mode:** If `META_PHONE_NUMBER_ID` or `META_ACCESS_TOKEN` is blank, `/api/auth/send-otp` accepts any valid 10-digit Indian mobile number and issues demo OTP **`123456`**.

---

## 3. WhatsApp Webhook (Inbound Member Replies)
Receives member replies (e.g., `"will pay on Friday"`, `"timing?"`, receipt queries) straight into `/fees` -> **WhatsApp Replies**.
1. Expose your deployment (Vercel / Cloudflare Tunnel / ngrok) over HTTPS.
2. In Meta App **WhatsApp -> Configuration -> Webhook**, set:
   - **Callback URL:** `https://YOUR_DOMAIN/api/whatsapp/webhook`
   - **Verify Token:** value of `META_WEBHOOK_VERIFY_TOKEN` in `.env.local` (default: `gympulse-webhook-verify`)
3. Subscribe to webhook field **`messages`**.

---

## 4. Google Sheets Live Sync (`googleapis`)
Appends/syncs Members, Attendance, Payments, and Broadcasts to tabs (`Members`, `Attendance`, `Payments`, `Broadcasts`).
1. In Google Cloud Console, enable the **Google Sheets API** and create a **Service Account** + JSON key.
2. Create a Google Sheet with 4 tabs named: `Members`, `Attendance`, `Payments`, `Broadcasts`.
3. Click **Share** on the Google Sheet and give **Editor** access to the Service Account email (`...@...gserviceaccount.com`).
4. Add the credentials to `.env.local`:
   ```env
   GOOGLE_SERVICE_ACCOUNT_EMAIL=gympulse-sync@your-project.iam.gserviceaccount.com
   GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   GOOGLE_SHEETS_SPREADSHEET_ID=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms
   ```

---

## 5. Automated Daily Dues & Reminders Cron
Set up a daily cron trigger (e.g., Vercel Cron or GitHub Actions) calling:
```bash
curl -X POST https://YOUR_DOMAIN/api/cron/daily-dues \
  -H "x-cron-secret: YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"members":[]}'
```
