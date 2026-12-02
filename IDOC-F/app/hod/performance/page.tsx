"use client";

import { useState } from "react";
import Link from "next/link";

const staffData = [
  { name: "Dr. Sarah Johnson", subject: "Mathematics", rating: 4.8, classes: 3, status: "Active" },
  { name: "Prof. Michael Chen", subject: "Physics", rating: 4.6, classes: 4, status: "Active" },
  { name: "Dr. Emily Watson", subject: "Chemistry", rating: 4.9, classes: 2, status: "Active" },
  { name: "Prof. Robert Kim", subject: "Biology", rating: 4.4, classes: 3, status: "On Leave" },
  { name: "Dr. Lisa Anderson", subject: "Computer Science", rating: 4.7, classes: 5, status: "Active" },
];

export default function HODPerformancePage() {
  const [tab, setTab] = useState("overview");

  return (
    <main className="min-h-screen bg-[#f4f5f7] dark:bg-[#0d0e10] text-[#111216] dark:text-white px-5 py-8 md:px-10 md:py-12">
      <div className="mx-auto max-w-[1350px]">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-10">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
              Faculty Management
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-[-0.05em]">
              Staff Performance
            </h1>
          </div>
          <Link
            href="/hod"
            className="inline-flex items-center gap-2 rounded-xl border border-black/[0.06] bg-white px-4 py-2 text-[10px] font-semibold text-black transition hover:bg-black/[0.03] dark:border-white/[0.06] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/10 lg:hidden"
          >
            ← Back to dashboard
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* SIDEBAR NAV */}
          <nav className="lg:col-span-3 hidden lg:block">
            <div className="space-y-1">
              {[
                ["overview", "Overview"],
                ["individual", "Individual Reviews"],
                ["goals", "Goals & Targets"],
              ].map(([key, label]) => (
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
              ))}
            </div>
          </nav>

          {/* CONTENT */}
          <div className="lg:col-span-9">
            <div className="rounded-2xl border border-black/[0.06] bg-white p-8 dark:border-white/[0.06] dark:bg-[#151619]">
              {tab === "overview" && (
                <>
                  <h2 className="text-xl font-bold mb-6">Department Performance Overview</h2>

                  {/* METRICS */}
                  <div className="grid md:grid-cols-3 gap-4 mb-8">
                    {[
                      ["Average Rating", "4.7", "/ 5.0", "↑ 0.2"],
                      ["Active Faculty", "4", "of 5", "↑ 1"],
                      ["Total Classes", "17", "this term", "→ 0"],
                    ].map(([label, value, sub, trend]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-black/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#151619]"
                      >
                        <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                          {label}
                        </p>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-2xl font-bold">{value}</span>
                          <span className="text-xs text-black/40 dark:text-white/40">{sub}</span>
                        </div>
                        <p className="mt-1 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {trend}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* STAFF TABLE */}
                  <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-black/30 mb-4">Faculty Performance</h3>
                  <div className="rounded-xl border border-black/[0.06] overflow-hidden dark:border-white/[0.06]">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-black/[0.06] bg-black/[0.02] dark:bg-white/[0.02] dark:border-white/[0.06]">
                          <th className="px-6 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                            Name
                          </th>
                          <th className="px-6 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                            Subject
                          </th>
                          <th className="px-6 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                            Rating
                          </th>
                          <th className="px-6 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                            Classes
                          </th>
                          <th className="px-6 py-3 text-[9px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {staffData.map((staff) => (
                          <tr key={staff.name} className="border-b border-black/[0.06] hover:bg-black/[0.02] dark:border-white/[0.06] dark:hover:bg-white/[0.02]">
                            <td className="px-6 py-4 font-medium">{staff.name}</td>
                            <td className="px-6 py-4">{staff.subject}</td>
                            <td className="px-6 py-4">
                              <span className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-emerald-500" />
                                {staff.rating}
                              </span>
                            </td>
                            <td className="px-6 py-4">{staff.classes}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                                staff.status === "Active"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                                  : "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"
                              }`}>
                                {staff.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
