"use client";

import Link from "next/link";
import ThemeToggle from "@/app/components/ThemeToggle";
import LogoutButton from "@/app/components/auth/LogoutButton";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#f5f5f3] text-[#111216] dark:bg-[#0c0d0f] dark:text-white">
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#111216]/90">
        <div className="mx-auto flex min-h-14 w-full max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:h-16 sm:gap-3 sm:px-5">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
              ID
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight">IDOC · Relearn</p>
              <p className="hidden truncate text-[9px] uppercase tracking-[0.14em] text-black/45 dark:text-white/45 min-[360px]:block sm:tracking-[0.18em]">
                Academic Onboarding
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <ThemeToggle />
            <div className="shrink-0">
              <LogoutButton label="Sign out" className="!w-auto whitespace-nowrap px-2.5 py-2.5 sm:px-3" />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto box-border w-full min-w-0 max-w-3xl scroll-pb-28 px-3 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
