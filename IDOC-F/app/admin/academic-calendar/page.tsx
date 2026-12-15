"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, Check, Settings2 } from "lucide-react";
import AdminShell from "@/components/academic/AdminShell";
import AcademicCalendar from "@/components/academic/AcademicCalendar";
import { useToast } from "@/components/toast/ToastContext";
import { currentAcademicYearIST, todayIST, WEEKDAY_NAMES_FULL } from "@/lib/dateUtils";
import { academicCalendarService } from "@/services/academicCalendar";
import { adminAcademicService } from "@/services/admin";
import type { CalendarDayStatus } from "@/types/academic";

export default function AdminAcademicCalendarPage() {
  const { showToast } = useToast();
  const [academicYear, setAcademicYear] = useState(currentAcademicYearIST());
  const [workingWeekdays, setWorkingWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [savingWeekdays, setSavingWeekdays] = useState(false);

  // Quick bulk-action form (Add Working Day / Holiday / Special Working Day)
  const [entryDate, setEntryDate] = useState(todayIST());
  const [entryStatus, setEntryStatus] = useState<CalendarDayStatus>("HOLIDAY");
  const [entryTitle, setEntryTitle] = useState("");
  const [entryReason, setEntryReason] = useState("");
  const [entryDescription, setEntryDescription] = useState("");
  const [savingEntry, setSavingEntry] = useState(false);

  const loadPolicy = useCallback(async () => {
    await Promise.resolve();
    try {
      const today = todayIST();
      const [y, m] = today.split("-").map(Number);
      const res = await academicCalendarService.getMonthCalendar({
        year: y,
        month: m,
        academicYear,
      });
      if (res?.calendar?.workingWeekdays?.length) {
        setWorkingWeekdays(res.calendar.workingWeekdays);
      }
    } catch {
      // keep default
    }
  }, [academicYear]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadPolicy();
    }, 0);
    return () => clearTimeout(t);
  }, [loadPolicy]);

  const toggleWeekday = (day: number) => {
    setWorkingWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSaveWeekdays = async () => {
    if (workingWeekdays.length === 0) {
      showToast({
        type: "error",
        title: "Invalid working week",
        message: "Select at least one normal working weekday.",
      });
      return;
    }

    try {
      setSavingWeekdays(true);
      await adminAcademicService.saveWorkingWeekdays({
        academicYear,
        workingWeekdays,
      });
      showToast({
        type: "success",
        title: "Working weekdays updated",
        message: "Explicit date overrides remain preserved.",
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Failed to save working weekdays",
        message: err instanceof Error ? err.message : "Could not update policy",
      });
    } finally {
      setSavingWeekdays(false);
    }
  };

  const handleCreateQuickEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryDate || !entryTitle.trim()) {
      showToast({
        type: "error",
        title: "Missing details",
        message: "Date and title/name are required.",
      });
      return;
    }

    try {
      setSavingEntry(true);
      await adminAcademicService.createCalendarEntry({
        date: entryDate,
        status: entryStatus,
        academicYear,
        holidayName: entryStatus === "HOLIDAY" ? entryTitle.trim() : "",
        eventName: entryStatus !== "HOLIDAY" ? entryTitle.trim() : "",
        reason: entryReason.trim() || entryTitle.trim(),
        description: entryDescription.trim(),
      });
      showToast({
        type: "success",
        title: "Calendar entry created",
        message: `${entryDate} marked as ${entryStatus.replace("_", " ")}.`,
      });
      setEntryTitle("");
      setEntryReason("");
      setEntryDescription("");
    } catch (err) {
      showToast({
        type: "error",
        title: "Could not add entry",
        message: err instanceof Error ? err.message : "Failed to create entry",
      });
    } finally {
      setSavingEntry(false);
    }
  };

  return (
    <AdminShell
      academicYear={academicYear}
      pageTitle="Academic Calendar"
      pageSubtitle="Authoritative Institution Calendar"
    >
      <div className="space-y-6">
        {/* Interactive Editable Calendar + Selected Date Side Panel + Upcoming Events */}
        <AcademicCalendar
          editable={true}
          initialAcademicYear={academicYear}
          showUpcomingEvents={true}
          compactEvents={false}
          title="Institution Academic Calendar"
        />

        {/* Bulk Calendar Management Tools */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Configure Normal Working Weekdays */}
          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
                Weekly Schedule Policy
              </p>
            </div>
            <h3 className="mt-1 text-lg font-bold">Configure Normal Working Weekdays</h3>
            <p className="mt-1 text-xs leading-5 text-black/55 dark:text-white/55">
              Choose which weekdays are normally working days for academic year{" "}
              <strong>{academicYear}</strong>. Sundays are not silently excluded if you enable them, and explicit date entries are never overwritten.
            </p>

            <div className="mt-4 flex items-center gap-2">
              <label htmlFor="policy-year" className="text-xs font-semibold text-black/60 dark:text-white/60">
                Academic Year:
              </label>
              <select
                id="policy-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="rounded-xl border border-black/[0.1] bg-white px-3 py-1.5 text-xs font-semibold dark:border-white/[0.1] dark:bg-[#1c1e22]"
              >
                {["2025-2026", "2026-2027", "2027-2028"].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WEEKDAY_NAMES_FULL.map((name, idx) => {
                const active = workingWeekdays.includes(idx);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleWeekday(idx)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-black/[0.08] bg-black/[0.02] text-black/65 hover:bg-black/[0.05] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/65"
                    }`}
                  >
                    <span>{name.slice(0, 3)}</span>
                    {active && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={savingWeekdays}
              onClick={handleSaveWeekdays}
              className="mt-5 rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {savingWeekdays ? "Saving..." : "Save Working Weekdays"}
            </button>
          </section>

          {/* Add Holiday / Special Working Day / Event Form */}
          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
            <div className="flex items-center gap-2">
              <CalendarPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
                Quick Date Entry
              </p>
            </div>
            <h3 className="mt-1 text-lg font-bold">Add Holiday or Special Working Day</h3>
            <p className="mt-1 text-xs leading-5 text-black/55 dark:text-white/55">
              Declare a holiday, special working day, or academic event for any date. Future day orders recalculate automatically.
            </p>

            <form onSubmit={handleCreateQuickEntry} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="quick-date" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                    Date
                  </label>
                  <input
                    id="quick-date"
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                  />
                </div>
                <div>
                  <label htmlFor="quick-status" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                    Status
                  </label>
                  <select
                    id="quick-status"
                    value={entryStatus}
                    onChange={(e) => setEntryStatus(e.target.value as CalendarDayStatus)}
                    className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                  >
                    <option value="HOLIDAY">HOLIDAY (Non-working)</option>
                    <option value="SPECIAL_WORKING">SPECIAL_WORKING (Advances rotation)</option>
                    <option value="WORKING">WORKING (Normal + optional event)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="quick-title" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  {entryStatus === "HOLIDAY" ? "Holiday Name" : "Event / Entry Name"}
                </label>
                <input
                  id="quick-title"
                  type="text"
                  required
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder={
                    entryStatus === "HOLIDAY"
                      ? "e.g. Christmas"
                      : entryStatus === "SPECIAL_WORKING"
                        ? "e.g. Special Saturday Classes"
                        : "e.g. Tech Symposium"
                  }
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div>
                <label htmlFor="quick-reason" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Reason
                </label>
                <input
                  id="quick-reason"
                  type="text"
                  value={entryReason}
                  onChange={(e) => setEntryReason(e.target.value)}
                  placeholder="e.g. Institution holiday / Academic compensation"
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div>
                <label htmlFor="quick-desc" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Description
                </label>
                <textarea
                  id="quick-desc"
                  rows={2}
                  value={entryDescription}
                  onChange={(e) => setEntryDescription(e.target.value)}
                  placeholder="Optional notice for students and faculty..."
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <button
                type="submit"
                disabled={savingEntry}
                className="w-full rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {savingEntry ? "Saving..." : "Add Calendar Entry"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
