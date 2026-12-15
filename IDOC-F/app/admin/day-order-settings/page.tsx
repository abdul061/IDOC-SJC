"use client";

import AdminShell from "@/components/academic/AdminShell";
import DayOrderSettings from "@/components/academic/DayOrderSettings";

export default function AdminDayOrderSettingsPage() {
  return (
    <AdminShell
      pageTitle="Day Order Settings"
      pageSubtitle="Six-Day Timetable Rotation Configuration"
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Day Order Rotation Settings
          </h2>
          <p className="mt-1 text-sm text-black/55 dark:text-white/55">
            Set the academic year starting date and initial day order (1–6). Holidays are automatically skipped during calculation.
          </p>
        </div>

        <DayOrderSettings />
      </div>
    </AdminShell>
  );
}
