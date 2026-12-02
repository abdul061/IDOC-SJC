"use client";

import { useState } from "react";
import Link from "next/link";

export default function StaffSettingsPage() {
  const [tab, setTab] = useState("profile");

  return (
    <main className="min-h-screen bg-[#f7f7f5] dark:bg-[#0c0d0f] text-[#111216] dark:text-white px-5 py-8 md:px-10 md:py-12">
      <div className="mx-auto max-w-[1350px]">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-10">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
              Account
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-[-0.05em]">
              Staff Settings
            </h1>
          </div>
          <Link
            href="/staff"
            className="inline-flex items-center gap-2 rounded-xl border border-black/[0.06] bg-white px-4 py-2 text-[10px] font-semibold text-black transition hover:bg-black/[0.03] dark:border-white/[0.06] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/10 lg:hidden"
          >
            ← Back to dashboard
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* SIDEBAR NAV */}
          <nav className="lg:col-span-3 hidden lg:block">
            <div className="space-y-1">
              {[["profile", "Profile"], ["password", "Change Password"], ["notifications", "Notifications"]].map(
                ([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-medium transition ${
                      tab === key
                        ? "bg-black/[0.05] text-black dark:bg-white/[0.05] dark:text-white"
                        : "text-black/40 dark:text-white/40 hover:bg-black/[0.02] dark:hover:bg-white/10"
                    }`}
                  >
                    {tab === key && <span className="w-1 h-4 rounded-full bg-black dark:bg-white" />}
                    {label}
                  </button>
                )
              )}
            </div>
          </nav>

          {/* CONTENT */}
          <div className="lg:col-span-9">
            <div className="rounded-2xl border border-black/[0.06] bg-white p-8 dark:border-white/[0.06] dark:bg-[#151619]">
              {tab === "profile" && (
                <>
                  <h2 className="text-xl font-bold mb-6">Profile Settings</h2>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Name
                      </label>
                      <input
                        type="text"
                        defaultValue="Professor"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        defaultValue="staff@idoc.edu"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Role
                      </label>
                      <input
                        type="text"
                        defaultValue="Staff / Faculty"
                        readOnly
                        className="w-full rounded-xl border border-black/[0.08] bg-black/[0.03] px-4 py-3 text-sm text-black/50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Department
                      </label>
                      <input
                        type="text"
                        defaultValue="Computer Science"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                  </div>
                  <button className="mt-8 inline-flex items-center gap-2 rounded-xl bg-black px-5 py-3 text-[10px] font-bold text-white transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/10 dark:bg-white dark:text-black">
                    Save Changes
                  </button>
                </>
              )}
              {tab === "password" && (
                <>
                  <h2 className="text-xl font-bold mb-6">Change Password</h2>
                  <form className="space-y-4 max-w-md">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Current Password
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        New Password
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-black/30 mb-2">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-sm focus:border-black dark:border-white/[0.08] dark:bg-[#121316] dark:text-white focus:ring-1 focus:ring-black"
                      />
                    </div>
                    <button
                      type="button"
                      className="w-full rounded-xl bg-black px-5 py-3 text-[10px] font-bold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-black"
                    >
                      Update Password
                    </button>
                  </form>
                </>
              )}
              {tab === "notifications" && (
                <>
                  <h2 className="text-xl font-bold mb-6">Notification Preferences</h2>
                  <div className="space-y-4">
                    {[
                      ["Email notifications", "Receive academic updates via email"],
                      ["Push notifications", "Receive real-time alerts on device"],
                      ["Weekly digest", "Get a weekly summary of activity"],
                    ].map(([title, desc]) => (
                      <div
                        key={title}
                        className="flex items-center justify-between p-4 rounded-xl border border-black/[0.06] bg-white dark:border-white/[0.06] dark:bg-[#151619]"
                      >
                        <div>
                          <p className="text-sm font-semibold">{title}</p>
                          <p className="text-[10px] text-black/40 dark:text-white/40">{desc}</p>
                        </div>
                        <button className="relative h-6 w-11 rounded-full border border-black/[0.12] bg-black/5 transition peer dark:border-white/[0.10] dark:bg-white/5">
                          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white transition peer-checked:translate-x-6 peer-checked:bg-white"></span>
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
