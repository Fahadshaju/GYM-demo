import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { GymPulseProvider } from "@/lib/gympulse-store";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GymPulse — Gym Members, UPI Fees & QR Attendance",
  description:
    "Mobile-first installable PWA for Indian gym owners: AI register import, WhatsApp reminders, direct UPI QR collection & 30-second rotating QR attendance.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GymPulse",
  },
};

export const viewport: Viewport = {
  themeColor: "#0E1116",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${plusJakartaSans.variable} ${inter.variable}`}
    >
      <body className="min-h-screen antialiased">
        <GymPulseProvider>
          <AppShell>{children}</AppShell>
        </GymPulseProvider>
      </body>
    </html>
  );
}
