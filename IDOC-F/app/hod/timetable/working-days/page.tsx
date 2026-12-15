"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/toast/ToastContext";
import {
  calendarService,
  AcademicCalendar,
  WorkingDay,
} from "@/services/calendar.service";
import ReadOnlyInstitutionalCalendar from "@/components/academic/AcademicCalendar";

const WEEKDAYS: { value: WorkingDay; label: string }[] = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export default function WorkingDaysPage() {
  const { showToast } = useToast();
  const [calendars, setCalendars] = useState<AcademicCalendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedCalendar, setSelectedCalendar] = useState<AcademicCalendar | null>(null);
  const [workingDays, setWorkingDays] = useState<WorkingDay[]>([1, 2, 3, 4, 5]);
  const [academicYear, setAcademicYear] = useState("");
  const [semesterStart, setSemesterStart] = useState("");
  const [semesterEnd, setSemesterEnd] = useState("");

  const loadCalendars = useCallback(async () => {
    try {
      setLoading(true);
      const data = await calendarService.getCalendars();
      setCalendars(data);
      if (data.length > 0) {
        selectCalendar(data[0]);
      }
    } catch (error) {
      console.error("Failed to load calendars:", error);
      showToast({
        type: "error",
        title: "Failed to load calendars",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const selectCalendar = (calendar: AcademicCalendar) => {
    setSelectedCalendar(calendar);
    setWorkingDays((calendar.workingWeekdays || [1, 2, 3, 4, 5]) as WorkingDay[]);
    setAcademicYear(calendar.academicYear || "");
    setSemesterStart(calendar.semesterStart ? calendar.semesterStart.split("T")[0] : "");
    setSemesterEnd(calendar.semesterEnd ? calendar.semesterEnd.split("T")[0] : "");
  };

  const toggleWorkingDay = (day: WorkingDay) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const isWorkingDaySelected = (day: WorkingDay) => workingDays.includes(day);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCalendar) return;

    try {
      setSaving(true);
      await calendarService.createCalendar({
        academicYear: academicYear.trim(),
        semesterStart: semesterStart,
        semesterEnd: semesterEnd,
        workingWeekdays: workingDays,
        department: selectedCalendar.department || undefined,
      });
      showToast({
        type: "success",
        title: "Calendar saved",
        message: "Working days have been updated successfully.",
      });
      await loadCalendars();
    } catch (error) {
      console.error("Save calendar error:", error);
      showToast({
        type: "error",
        title: "Failed to save calendar",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedCalendar) return;
    try {
      setSaving(true);
      await calendarService.publishCalendar(selectedCalendar._id);
      showToast({
        type: "success",
        title: "Calendar published",
        message: "Academic calendar is now published and visible to students.",
      });
      await loadCalendars();
    } catch (error) {
      console.error("Publish calendar error:", error);
      showToast({
        type: "error",
        title: "Failed to publish calendar",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadCalendars();
  }, [loadCalendars]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Working Days</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Set Working Days</h1>
        <p className="py-16 text-center text-sm text-black/50">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Working Days</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Set Working Days</h1>
      <p className="mt-2 text-sm text-black/55 dark:text-white/50">
        View the authoritative institution-wide academic calendar (managed by Administration) and department-level working weekday metadata.
      </p>

      <div className="mt-6 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
        Institution-wide working days, holidays, and day-order settings are managed exclusively by Administrators. Department calendars cannot override the institution-wide day order.
      </div>

      <div className="mt-6">
        <ReadOnlyInstitutionalCalendar
          editable={false}
          showUpcomingEvents={true}
          compactEvents={true}
          title="Authoritative Institution Calendar (Read-Only)"
        />
      </div>

      <section className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.035]">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold">Academic Calendar</h2>
            <p className="mt-1 text-xs text-black/40">Set semester dates and working weekdays</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-2 text-black/60">Academic Year</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026-27"
                className="w-full rounded-xl border border-black/[0.12] bg-black/[0.02] px-4 py-3 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-2 text-black/60">Semester Start</label>
              <input
                type="date"
                value={semesterStart}
                onChange={(e) => setSemesterStart(e.target.value)}
                className="w-full rounded-xl border border-black/[0.12] bg-black/[0.02] px-4 py-3 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-2 text-black/60">Semester End</label>
              <input
                type="date"
                value={semesterEnd}
                onChange={(e) => setSemesterEnd(e.target.value)}
                className="w-full rounded-xl border border-black/[0.12] bg-black/[0.02] px-4 py-3 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-3 text-black/60">Working Weekdays</label>
            <div className="grid grid-cols-7 gap-2">
              {WEEKDAYS.map((day) => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleWorkingDay(day.value)}
                  className={`rounded-xl px-3 py-2 text-[10px] font-semibold transition ${
                    isWorkingDaySelected(day.value)
                      ? "bg-black text-white"
                      : "bg-black/[0.04] text-black/45 hover:bg-black hover:text-black"
                  }`}
                >
                  {day.label.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={handlePublish}
              className={`rounded-xl px-5 py-2.5 text-xs font-semibold transition ${
                selectedCalendar?.published
                  ? "text-black/40 hover:bg-black/5"
                  : "bg-black text-white hover:bg-black/90"
              }`} disabled={selectedCalendar?.published || saving}
            >
              {selectedCalendar?.published ? "Already Published" : "Publish Calendar"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Working Days"}
            </button>
          </div>
        </form>
      </section>

      {calendars.length > 0 && (
        <section className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.035]">
          <h2 className="text-xl font-bold mb-4">Existing Calendars</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] bg-black/[0.02]">
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">Academic Year</th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">Semester</th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">Working Days</th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">Status</th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">Actions</th>
                </tr>
              </thead>
              <tbody>
                {calendars.map((cal) => (
                  <tr key={cal._id} className="border-b border-black/[0.05] last:border-0">
                    <td className="px-4 py-4 font-medium">{cal.academicYear}</td>
                    <td className="px-4 py-4">
                      {new Date(cal.semesterStart).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} –{" "}
                      {new Date(cal.semesterEnd).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                    </td>
                    <td className="px-4 py-4">
                      {(cal.workingWeekdays || [])
                        .map((d) => WEEKDAYS.find((w) => w.value === d)?.label.slice(0, 3))
                        .join(", ")}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                        cal.published
                          ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                          : "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"
                      }`}>
                        {cal.published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {!cal.published && (
                        <button
                          onClick={() => handlePublish()}
                          disabled={saving}
                          className="text-[10px] font-semibold text-black/50 hover:text-black dark:text-white/40 dark:hover:text-white"
                        >
                          Publish
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
