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
    },
  }),
});
