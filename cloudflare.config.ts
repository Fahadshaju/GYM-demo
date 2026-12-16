import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "552f65037d45230608486c9c408f1ab6",
  worker: defineWorker({
    name: "ironpulse-gym-pwa",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-16",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text(
        "https://wnbnuscvuvfqkxpmwlgx.supabase.co"
      ),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(
        "sb_publishable_P0NGEeDxFyQ4MNCeLQYd_A_RsLHkUoQ"
      ),
      META_PHONE_NUMBER_ID: bindings.text("1475618265639821"),
      GOOGLE_SHEETS_SPREADSHEET_ID: bindings.text(
        "16kkiRBKpNWrgmELBibZChLVxu23Ups8R_dZK93hSheM"
      ),
      GOOGLE_SERVICE_ACCOUNT_EMAIL: bindings.text(
        "gym-demo@warm-scout-517908-g2.iam.gserviceaccount.com"
      ),
      GOOGLE_PRIVATE_KEY: bindings.secret(),
      META_ACCESS_TOKEN: bindings.secret(),
      META_WEBHOOK_VERIFY_TOKEN: bindings.secret(),
      OTP_SECRET: bindings.secret(),
      CRON_SECRET: bindings.secret(),
    },
  }),
});
