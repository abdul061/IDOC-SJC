"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/toast/ToastContext";
import { apiClient } from "@/lib/apiClient";
import {
  calendarService,
  Timetable,
  TimetableEntry,
} from "@/services/calendar.service";

const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];

const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function TimetablePage() {
  const { showToast } = useToast();
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [classes, setClasses] = useState<{ _id: string; name: string; section: string }[]>([]);
  const [subjects, setSubjects] = useState<{ _id: string; name: string; code: string }[]>([]);
  const [staff, setStaff] = useState<{ _id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [semester, setSemester] = useState(1);

  // Grid state: weekday -> period -> entry
  const [grid, setGrid] = useState<Map<string, TimetableEntry>>(new Map());

  const gridKey = (weekday: number, period: number) => `${weekday}-${period}`;

  const loadReferenceData = useCallback(async () => {
    try {
      setLoading(true);
      const [classesData, subjectsData, staffData] = await Promise.all([
        apiClient("/api/classes"),
        apiClient("/api/subjects"),
        apiClient("/api/staff"),
      ]);
      setClasses(classesData.classes || classesData.data?.classes || []);
      setSubjects(subjectsData.subjects || subjectsData.data?.subjects || []);
      setStaff(staffData.staff || staffData.users || []);
    } catch (error) {
      console.error("Failed to load reference data:", error);
      showToast({
        type: "error",
        title: "Failed to load reference data",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadTimetable = useCallback(async () => {
    if (!selectedClassId) return;
    try {
      const data = await calendarService.getTimetable(selectedClassId);
      setTimetable(data);
      if (data?.entries) {
        const newGrid = new Map<string, TimetableEntry>();
        data.entries.forEach((e) => newGrid.set(gridKey(e.weekday, e.period), e));
        setGrid(newGrid);
      }
    } catch (error) {
      console.error("Failed to load timetable:", error);
      if ((error as Error).message?.includes("404")) {
        setTimetable(null);
      } else {
        showToast({
          type: "error",
          title: "Failed to load timetable",
          message: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  }, [selectedClassId, showToast]);

  const handleClassChange = (id: string) => {
    setSelectedClassId(id);
    setGrid(new Map());
    setTimetable(null);
  };

  const handleCellClick = (
    weekday: number,
    period: number,
    entry: TimetableEntry | undefined
  ) => {
    const key = gridKey(weekday, period);
    if (entry) {
      // Clear cell
      const newGrid = new Map(grid);
      newGrid.delete(key);
      setGrid(newGrid);
      return;
    }

    // Open a simple inline editor via prompt-like flow
    const subjectName = window.prompt("Select subject (enter subject ID)");
    if (!subjectName) return;
    const staffId = window.prompt("Enter staff ID");
    if (!staffId) return;
    const startTime = window.prompt("Start time (HH:MM)", "09:00");
    if (!startTime) return;
    const endTime = window.prompt("End time (HH:MM)", "10:00");
    if (!endTime) return;

    const newEntry: TimetableEntry = {
      weekday,
      period,
      startTime,
      endTime,
      subject: subjectName,
      staff: staffId,
    };

    const newGrid = new Map(grid);
    newGrid.set(key, newEntry);
    setGrid(newGrid);
  };

  const handleSave = async () => {
    if (!selectedClassId) return;
    try {
      setSaving(true);
      const entries = Array.from(grid.values());
      await calendarService.saveTimetable({
        classId: selectedClassId,
        academicYear,
        semester: Number(semester),
        entries,
      });
      showToast({
        type: "success",
        title: "Timetable saved",
        message: "Timetable draft has been saved. Publish it to make it visible to students.",
      });
      await loadTimetable();
    } catch (error) {
      console.error("Save timetable error:", error);
      showToast({
        type: "error",
        title: "Failed to save timetable",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!timetable?._id) return;
    try {
      setSaving(true);
      await calendarService.publishTimetable(timetable._id);
      showToast({
        type: "success",
        title: "Timetable published",
        message: "Timetable is now visible to students.",
      });
      await loadTimetable();
    } catch (error) {
      console.error("Publish timetable error:", error);
      showToast({
        type: "error",
        title: "Failed to publish timetable",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    if (selectedClassId) loadTimetable();
  }, [selectedClassId, loadTimetable]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Timetable</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Manage Timetable</h1>
        <p className="py-16 text-center text-sm text-black/50">Loading…</p>
      </main>
    );
  }

  const entriesByWeekday = (weekday: number) =>
    PERIODS.map((p) => grid.get(gridKey(weekday, p)));

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Timetable</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Manage Timetable</h1>
      <p className="mt-2 text-sm text-black/55 dark:text-white/50">
        Drag subjects into time slots to build the weekly schedule.
      </p>

      <section className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.035]">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold">Class Timetable</h2>
            <p className="mt-1 text-xs text-black/40">Build weekly schedule for a class</p>
          </div>

          <div className="flex items-end gap-3">
            <select
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="rounded-xl border border-black/[0.12] bg-black/[0.02] px-4 py-3 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} – {c.section}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Year"
              className="w-24 rounded-xl border border-black/[0.12] bg-black/[0.02] px-3 py-2 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
            />
            <select
              value={String(semester)}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="rounded-xl border border-black/[0.12] bg-black/[0.02] px-3 py-2 text-sm focus:border-black/30 dark:border-white/[0.10] dark:bg-white/[0.03]"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {!selectedClassId ? (
        <div className="mt-8 rounded-2xl border border-dashed border-black/15 px-12 py-20 text-center dark:border-white/15">
          <h2 className="font-medium">Select a class to manage timetable</h2>
          <p className="mt-2 text-sm text-black/50">Choose a class from the dropdown above to start building its timetable.</p>
        </div>
      ) : (
        <>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-full border-collapse text-[10px]">
              <thead>
                <tr className="border-b border-black/[0.06] bg-black/[0.02]">
                  <th className="px-3 py-3 text-left font-semibold uppercase tracking-[0.12em] text-black/25">Period / Time</th>
                  {WEEKDAYS.map((d) => (
                    <th key={d.value} className="px-3 py-3 text-center font-semibold uppercase tracking-[0.12em] text-black/25">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map((period) => {
                  // Find time from any entry in this period
                  const timeEntry = WEEKDAYS
                    .map((d) => grid.get(gridKey(d.value, period)))
                    .find((e) => e);
                  return (
                    <tr key={period} className="border-b border-black/[0.05]">
                      <td className="px-3 py-4 font-medium text-black/60">
                        Period {period}{" "}
                        {timeEntry ? (
                          <span className="ml-1 text-[9px] text-black/30">{timeEntry.startTime}–{timeEntry.endTime}</span>
                        ) : null}
                      </td>
                      {WEEKDAYS.map((d) => (
                        <td
                          key={d.value}
                          className="px-3 py-4 text-center h-24"
                          onClick={() => handleCellClick(d.value, period, grid.get(gridKey(d.value, period)))}
                        >
                          {grid.get(gridKey(d.value, period)) ? (
                            <div className="flex flex-col items-center justify-center h-full gap-1">
                              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black text-[9px] font-bold text-white">
                                {subjects.find((s) => s._id === grid.get(gridKey(d.value, period))?.subject)?.code || "SUBJ"}
                              </div>
                              <span className="text-[9px] text-black/40">{staff.find((s) => s._id === grid.get(gridKey(d.value, period))?.staff)?.name || "Staff"}</span>
                            </div>
                          ) : (
                            <div className="h-full flex items-center justify-center">
                              <span className="text-black/10">+</span>
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex justify-end gap-3">
            <button
              type="button"
              disabled={saving || grid.size === 0}
              onClick={handleSave}
              className={`rounded-xl px-5 py-2.5 text-xs font-semibold transition ${
                grid.size === 0
                  ? "text-black/40 hover:bg-black/5"
                  : "bg-black text-white hover:bg-black/90 disabled:opacity-50"
              }`}
            >
              {saving ? "Saving…" : "Save Timetable Draft"}
            </button>
            {timetable?._id && (
              <button
                type="button"
                onClick={handlePublish}
                className={`rounded-xl px-5 py-2.5 text-xs font-semibold transition ${
                  timetable.status === "published"
                    ? "text-black/40 hover:bg-black/5"
                    : "bg-black text-white hover:bg-black/90 disabled:opacity-50"
                }`} disabled={timetable.status === "published" || saving}
              >
                {timetable.status === "published" ? "Already Published" : "Publish Timetable"}
              </button>
            )}
          </div>

          {timetable && timetable.status === "published" && (
            <p className="mt-4 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
              ✓ Timetable is published and visible to students
            </p>
          )}
        </>
      )}
    </main>
  );
}
