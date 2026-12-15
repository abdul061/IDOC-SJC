"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Briefcase,
  CalendarDays,
  CalendarOff,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  RotateCw,
  Sparkles,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import RoleGuard from "@/app/components/auth/RoleGuard";
import ThemeToggle from "@/app/components/ThemeToggle";
import { logout } from "@/lib/auth";
import { currentAcademicYearIST, formatISTDate, todayIST } from "@/lib/dateUtils";
import { getCurrentUser } from "@/services/auth.service";

interface AdminShellProps {
  children: React.ReactNode;
  academicYear?: string;
  pageTitle?: string;
  pageSubtitle?: string;
  notificationCount?: number;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/admin/dashboard", Icon: LayoutDashboard },
  { label: "Users & Approvals", href: "/admin/users", Icon: Users },
  { label: "Academic Calendar", href: "/admin/academic-calendar", Icon: CalendarDays },
  { label: "Day Order Settings", href: "/admin/day-order-settings", Icon: RotateCw },
  { label: "Working Days", href: "/admin/academic-calendar?view=working-days", Icon: Briefcase },
  { label: "Holidays", href: "/admin/academic-calendar?view=holidays", Icon: CalendarOff },
  { label: "Academic Events", href: "/admin/academic-calendar?view=events", Icon: Sparkles },
  { label: "Announcements", href: "/admin/dashboard#announcements", Icon: Megaphone },
  { label: "My Profile", href: "/admin/profile", Icon: UserCircle },
];

export default function AdminShell({
  children,
  academicYear,
  pageTitle = "IDOC Administration",
  pageSubtitle = "Centralized academic governance & timetable rotation",
  notificationCount = 0,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminName, setAdminName] = useState("Administrator");
  const [adminEmail, setAdminEmail] = useState("");

  useEffect(() => {
    getCurrentUser()
      .then((res) => {
        if (res?.user?.name) setAdminName(res.user.name);
        if (res?.user?.email) setAdminEmail(res.user.email);
      })
      .catch(() => {});
  }, []);

  const todayKey = todayIST();
  const effectiveYear = academicYear || currentAcademicYearIST();

  const renderNav = (onSelect?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-black/35 dark:text-white/35">
        Administration
      </p>
      {NAV_ITEMS.map(({ label, href, Icon }) => {
        const isActive =
          href === "/admin/dashboard"
            ? pathname === "/admin/dashboard"
            : href === "/admin/users"
              ? pathname === "/admin/users"
              : href === "/admin/academic-calendar"
                ? pathname === "/admin/academic-calendar"
                : href === "/admin/day-order-settings"
                  ? pathname === "/admin/day-order-settings"
                  : href === "/admin/profile"
                    ? pathname === "/admin/profile"
                    : false;

        return (
          <Link
            key={label}
            href={href}
            onClick={onSelect}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
              isActive
                ? "bg-black/[0.06] font-semibold text-black dark:bg-white/10 dark:text-white"
                : "text-black/55 hover:bg-black/[0.04] hover:text-black dark:text-white/55 dark:hover:bg-white/[0.06] dark:hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="flex min-h-screen bg-[#f4f5f7] text-[#111216] dark:bg-[#0c0d0f] dark:text-white">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[260px] shrink-0 flex-col border-r border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-[#111216] lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-black/[0.06] px-6 dark:border-white/[0.07]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
              ID
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight">IDOC Admin</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-black/40 dark:text-white/40">
                Relearn Portal
              </p>
            </div>
          </div>

          {renderNav()}

          <div className="border-t border-black/[0.06] p-4 dark:border-white/[0.07]">
            <div className="mb-3 flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.02] p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-bold text-white">
                {adminName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{adminName}</p>
                <p className="truncate text-[10px] text-black/45 dark:text-white/45">
                  {adminEmail || "Institution Admin"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => logout("/admin/login")}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-xs font-semibold text-black transition hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.08]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <aside className="absolute left-0 top-0 flex h-dvh w-[270px] flex-col bg-white shadow-2xl dark:bg-[#111216]">
              <div className="flex h-20 items-center justify-between border-b border-black/[0.06] px-5 dark:border-white/[0.07]">
                <span className="text-sm font-bold">IDOC Admin</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-black/60 hover:bg-black/[0.05] dark:text-white/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(() => setMobileOpen(false))}
              <div className="border-t border-black/[0.06] p-4 dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => logout("/admin/login")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-black/[0.08] px-3 py-2 text-xs font-semibold dark:border-white/[0.08]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-black/[0.06] bg-white/85 px-5 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#111216]/85 md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.08] bg-white dark:border-white/[0.08] dark:bg-white/[0.05] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/40 dark:text-white/40">
                  {pageTitle}
                </p>
                <h1 className="text-sm font-semibold sm:text-base">{pageSubtitle}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden items-center gap-2 rounded-xl border border-black/[0.07] bg-[#f7f7f5] px-3 py-1.5 text-xs dark:border-white/[0.08] dark:bg-white/[0.04] md:flex">
                <span className="font-semibold">{effectiveYear}</span>
                <span className="text-black/30 dark:text-white/30">·</span>
                <span className="text-black/60 dark:text-white/60">
                  {formatISTDate(todayKey, { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>

              <div
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white dark:border-white/[0.08] dark:bg-white/[0.05]"
                title={`${notificationCount} upcoming events`}
              >
                <Bell className="h-4 w-4 text-black/70 dark:text-white/70" />
                {notificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white">
                    {notificationCount}
                  </span>
                )}
              </div>

              <ThemeToggle />

              <div
                className="hidden h-9 items-center gap-2 rounded-xl border border-black/[0.07] bg-white px-3 text-xs font-semibold dark:border-white/[0.08] dark:bg-white/[0.05] sm:flex"
                title={adminEmail}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-600 text-[10px] font-bold text-white">
                  {adminName.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{adminName}</span>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1380px] flex-1 p-5 md:p-8">
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
