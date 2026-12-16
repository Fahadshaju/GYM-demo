"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  IndianRupee,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Moon,
  QrCode,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import { MemberOnboardingModal } from "@/components/MemberOnboardingModal";
import { useGymPulse } from "@/lib/gympulse-store";

const CHROMELESS_PREFIXES = ["/welcome", "/login", "/setup", "/pay", "/member"];
const MEMBER_ALLOWED_PREFIXES = ["/member", "/pay", "/login", "/welcome"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isHydrated,
    gym,
    user,
    theme,
    toggleTheme,
    payments,
    whatsappMessages,
    logout,
  } = useGymPulse();

  const needsMemberOnboarding =
    isHydrated &&
    Boolean(user) &&
    user?.role === "member" &&
    !user.profileCompleted;

  const isMemberLockedOut =
    isHydrated &&
    user?.role === "member" &&
    !MEMBER_ALLOWED_PREFIXES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (isMemberLockedOut) {
      router.replace("/member");
    }
  }, [isMemberLockedOut, router]);

  if (isMemberLockedOut) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Opening your Member App...
      </div>
    );
  }

  const isChromeless = CHROMELESS_PREFIXES.some((p) => pathname.startsWith(p));
  if (isChromeless) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)]">
        {children}
        {needsMemberOnboarding && (
          <MemberOnboardingModal onComplete={() => router.push("/member")} />
        )}
      </div>
    );
  }

  const pendingPaymentsCount = payments.filter(
    (p) => p.status === "pending_verification"
  ).length;
  const unreadWaCount = whatsappMessages.filter(
    (m) => m.status === "unread"
  ).length;
  const feesAndWaBadge = pendingPaymentsCount + unreadWaCount;

  const navItems = [
    { href: "/", label: "Home", icon: Home, badge: 0 },
    { href: "/members", label: "Members", icon: Users, badge: 0 },
    { href: "/scan", label: "Scan", icon: QrCode, badge: 0 },
    { href: "/fees", label: "Fees", icon: IndianRupee, badge: feesAndWaBadge },
    { href: "/more", label: "More", icon: MoreHorizontal, badge: 0 },
  ];

  const desktopLinks = [
    { href: "/", label: "Dashboard", icon: Home, badge: 0 },
    { href: "/members", label: "Members", icon: Users, badge: 0 },
    { href: "/scan", label: "Wall QR Attendance", icon: QrCode, badge: 0 },
    {
      href: "/fees",
      label: "Fees, UPI & WhatsApp",
      icon: IndianRupee,
      badge: feesAndWaBadge,
    },
    { href: "/more", label: "Settings & APIs", icon: MoreHorizontal, badge: 0 },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:flex">
          <div>
            <Link
              href="/"
              className="mb-6 flex items-center gap-3 rounded-2xl px-2 py-1.5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-lime)] text-[var(--accent-ink)] shadow-sm">
                <Zap className="h-5 w-5 fill-current" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold tracking-tight">
                  GymPulse
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {gym.name}
                </p>
              </div>
            </Link>

            <nav className="space-y-1.5">
              {desktopLinks.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                      active
                        ? "bg-[var(--accent-lime)] text-[var(--accent-ink)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.badge > 0 && (
                      <span
                        className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active
                            ? "bg-black/15 text-[var(--accent-ink)]"
                            : "bg-rose-500 text-white"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold"
            >
              <span className="flex items-center gap-2">
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[var(--accent-lime)]" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
                {theme === "dark" ? "Light Mode" : "Dark Charcoal"}
              </span>
              <span className="text-[11px] uppercase text-[var(--text-muted)]">
                {theme}
              </span>
            </button>

            <div className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">
                  {user?.name ?? gym.ownerName}
                </p>
                <p className="truncate text-[11px] capitalize text-[var(--text-muted)]">
                  {user?.role ?? "owner"} · +91 {user?.phone || gym.ownerPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/login");
                }}
                title="Sign out"
                className="rounded-lg p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md md:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-lime)] text-[var(--accent-ink)]">
                <Zap className="h-4 w-4 fill-current" />
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  GymPulse
                </p>
                <p className="max-w-[160px] truncate text-[10px] text-[var(--text-muted)]">
                  {gym.name}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/fees"
                aria-label="WhatsApp & Fees"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                <MessageSquare className="h-4 w-4" />
                {unreadWaCount > 0 && (
                  <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadWaCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[var(--accent-lime)]" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </header>

          <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-1 pb-2 pt-1.5 backdrop-blur-md md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[var(--accent-lime)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.badge > 0 && (
                  <span className="tabular-nums absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {needsMemberOnboarding && (
        <MemberOnboardingModal onComplete={() => router.push("/member")} />
      )}
    </div>
  );
}
