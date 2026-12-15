"use client";

import { useState } from "react";
import StaffSidebar from "../components/staff/StaffSideBar";
import StaffTopBar from "../components/staff/StaffTopBar";
import Link from "next/link";
import RoleGuard from "../components/auth/RoleGuard";
export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <RoleGuard allowedRoles={["staff"]}>
      <div className="min-h-screen bg-[#f7f7f5] dark:bg-[#0c0d0f]">

        {/* MOBILE SIDEBAR */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden">

            {/* BACKDROP */}
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              aria-label="Close sidebar"
            />

            {/* SIDEBAR */}
            <aside
              className="
                absolute left-0 top-0
                flex h-dvh w-[270px]
                flex-col
                bg-[#111216]
                text-white
                shadow-2xl
              "
            >

              {/* LOGO */}
              <div className="flex h-20 shrink-0 items-center justify-between px-6">

                <div className="flex items-center gap-2">

                  <div className="
                    flex h-8 w-8
                    items-center justify-center
                    rounded-xl
                    bg-white
                    text-sm font-bold
                    text-black
                  ">
                    ✦
                  </div>

                  <span className="text-lg font-semibold">
                    acadia
                  </span>

                </div>

                {/* CLOSE */}
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="
                    flex h-8 w-8
                    items-center justify-center
                    rounded-xl
                    text-lg text-white/50
                    hover:bg-white/10
                    hover:text-white
                  "
                >
                  ×
                </button>

              </div>

              {/* NAVIGATION */}
            <nav className="flex-1 overflow-y-auto px-4">

  <p className="px-3 pb-3 pt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">
    Teaching
  </p>

  <Link
    href="/staff"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center text-xs">◉</span>
    Overview
  </Link>

  <Link
    href="/staff/subjects"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center text-xs">◇</span>
    My Subjects
  </Link>

  <Link
    href="/staff/teaching-studio"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center text-xs">✦</span>
    Teaching Studio
  </Link>

  <Link
    href="/staff/content"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center text-xs">▱</span>
    Content
  </Link>

  <p className="px-3 pb-3 pt-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">
    Workspace
  </p>

  <Link
    href="/staff/saved-plans"
    onClick={() => setMobileSidebarOpen(false)}
    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center">◌</span>
    Saved plans
  </Link>

  <Link
    href="/staff/profile"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center">◉</span>
    Profile
  </Link>

  <Link
    href="/staff/settings"
    onClick={() => setMobileSidebarOpen(false)}
    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
  >
    <span className="w-4 text-center">⚙</span>
    Settings
  </Link>

</nav>

            {/* PROFILE */}
            <div className="shrink-0 p-4">

              <div className="
                flex items-center gap-3
                rounded-2xl
                border border-white/[0.08]
                bg-white/[0.04]
                p-3
              ">

                <div className="
                  flex h-9 w-9
                  items-center justify-center
                  rounded-xl
                  bg-white
                  text-xs font-bold
                  text-black
                ">
                  P
                </div>

                <div>
                  <p className="text-xs font-semibold">
                    Professor
                  </p>

                  <p className="mt-0.5 text-[10px] text-white/30">
                    Faculty member
                  </p>
                </div>

              </div>

            </div>

          </aside>
        </div>
      )}

        {/* DESKTOP + CONTENT */}
        <div className="flex min-h-screen">

          {/* DESKTOP SIDEBAR */}
          <StaffSidebar />

          {/* MAIN */}
          <div className="flex min-w-0 flex-1 flex-col">

            <StaffTopBar
    onMenuClick={() => setMobileSidebarOpen(true)}
  />

            <main className="min-w-0 flex-1">
              {children}
            </main>

          </div>

        </div>

      </div>
    </RoleGuard>
  );
}
