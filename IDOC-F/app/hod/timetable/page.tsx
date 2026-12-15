"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/toast/ToastContext";
import { apiClient } from "@/lib/apiClient";
import {
  calendarService,
  Timetable,
  TimetableEntry,
} from "@/services/calendar.service";
import { useDayOrder } from "@/hooks/useDayOrder";
import DayOrderCard from "@/components/academic/DayOrderCard";

const DAY_ORDERS = [
  { value: 1, label: "Day Order 1" },
  { value: 2, label: "Day Order 2" },
  { value: 3, label: "Day Order 3" },
  { value: 4, label: "Day Order 4" },
  { value: 5, label: "Day Order 5" },
  { value: 6, label: "Day Order 6" },
];

const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function HodTimetablePage() {
  const { showToast } = useToast();
  const { dayInfo, loading: dayLoading, error: dayError } = useDayOrder();
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [classes, setClasses] = useState<{ _id: string; name: string; section?: string; academicYear?: string; semester?: number }[]>([]);
  const [subjects, setSubjects] = useState<{ _id: string; name: string; code: string; class?: string | { _id: string } }[]>([]);
  const [staff, setStaff] = useState<{ _id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-2027");
  const [semester, setSemester] = useState(1);

  const [grid, setGrid] = useState<Map<string, TimetableEntry>>(new Map());
  const [editingSlot, setEditingSlot] = useState<{ dayOrder: number; period: number } | null>(null);
  const [slotSubject, setSlotSubject] = useState("");
  const [slotStaff, setSlotStaff] = useState("");
  const [slotStart, setSlotStart] = useState("09:00");
  const [slotEnd, setSlotEnd] = useState("10:00");
  const [slotRoom, setSlotRoom] = useState("");

  const gridKey = (dayOrder: number, period: number) => `${dayOrder}-${period}`;

  const loadReferenceData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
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
    await Promise.resolve();
    try {
      const data = await calendarService.getTimetable(selectedClassId);
      setTimetable(data);
      const newGrid = new Map<string, TimetableEntry>();
      if (data?.entries) {
        data.entries.forEach((e) => {
          const entry = e as Omit<TimetableEntry, "subject" | "staff"> & {
            subject?: string | { _id: string };
            staff?: string | { _id: string };
          };
          const slot = Number(entry.dayOrder ?? entry.weekday);
          if (slot >= 1 && slot <= 6) {
            newGrid.set(gridKey(slot, entry.period), {
              ...entry,
              dayOrder: slot,
              weekday: entry.weekday ?? slot,
              subject: typeof entry.subject === "object" ? entry.subject?._id || "" : entry.subject || "",
              staff: typeof entry.staff === "object" ? entry.staff?._id || "" : entry.staff || "",
            });
          }
        });
      }
      setGrid(newGrid);
    } catch (error) {
      if ((error as Error).message?.includes("404")) {
        setTimetable(null);
        setGrid(new Map());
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
    const cls = classes.find((c) => c._id === id);
    if (cls?.academicYear) setAcademicYear(cls.academicYear);
    if (cls?.semester) setSemester(cls.semester);
  };

  const classSubjects = subjects.filter((s) => {
    const cid = typeof s.class === "object" ? s.class?._id : s.class;
    return !selectedClassId || !cid || cid === selectedClassId;
  });

  const openSlotEditor = (dayOrder: number, period: number) => {
    const existing = grid.get(gridKey(dayOrder, period));
    setEditingSlot({ dayOrder, period });
    setSlotSubject(existing?.subject || classSubjects[0]?._id || "");
    setSlotStaff(existing?.staff || staff[0]?._id || "");
    setSlotStart(existing?.startTime || "09:00");
    setSlotEnd(existing?.endTime || "10:00");
    setSlotRoom(existing?.classroom || "");
  };

  const saveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !slotSubject || !slotStaff) return;
    const newGrid = new Map(grid);
    newGrid.set(gridKey(editingSlot.dayOrder, editingSlot.period), {
      weekday: editingSlot.dayOrder,
      dayOrder: editingSlot.dayOrder,
      period: editingSlot.period,
      startTime: slotStart,
      endTime: slotEnd,
      subject: slotSubject,
      staff: slotStaff,
      classroom: slotRoom.trim(),
    });
    setGrid(newGrid);
    setEditingSlot(null);
  };

  const clearSlot = () => {
    if (!editingSlot) return;
    const newGrid = new Map(grid);
    newGrid.delete(gridKey(editingSlot.dayOrder, editingSlot.period));
    setGrid(newGrid);
    setEditingSlot(null);
  };

  const handleSave = async () => {
    if (!selectedClassId) return;
    try {
      setSaving(true);
      const entries = Array.from(grid.values());
      const res = await calendarService.saveTimetable({
        classId: selectedClassId,
        academicYear,
        semester: Number(semester),
        entries,
      });
      if (res.timetable) setTimetable(res.timetable);
      showToast({
        type: "success",
        title: "Timetable draft saved",
        message: "Click Publish Timetable to make it live for students and faculty.",
      });
      await loadTimetable();
    } catch (error) {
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
        message: "Timetable is now active for students and faculty.",
      });
      await loadTimetable();
    } catch (error) {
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
    const t = setTimeout(() => {
      void loadReferenceData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadReferenceData]);

  useEffect(() => {
    if (!selectedClassId) return;
    const t = setTimeout(() => {
      void loadTimetable();
    }, 0);
    return () => clearTimeout(t);
  }, [selectedClassId, loadTimetable]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">Timetable</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Manage Timetable</h1>
        <p className="py-16 text-center text-sm text-black/50 dark:text-white/50">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 md:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-400">
          Department Timetable
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight">
          Manage Class Timetable (Day Orders 1–6)
        </h1>
        <p className="mt-1 text-sm text-black/55 dark:text-white/55">
          Assign subjects and faculty across Day Orders 1–6. Today&apos;s active schedule is derived automatically from the institutional calendar.
        </p>
      </div>

      <DayOrderCard dayInfo={dayInfo} loading={dayLoading} error={dayError} />

      <section className="rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-[#151619]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold">Select Class</h2>
            <p className="text-xs text-black/45 dark:text-white/45">
              Click any cell below to add, edit, or remove a period.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="rounded-xl border border-black/[0.12] bg-white px-4 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                  {c.section ? ` – ${c.section}` : ""}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Academic Year"
              className="w-28 rounded-xl border border-black/[0.12] bg-white px-3 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
            />
            <select
              value={String(semester)}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="rounded-xl border border-black/[0.12] bg-white px-3 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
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
        <div className="rounded-2xl border border-dashed border-black/15 px-10 py-16 text-center dark:border-white/15">
          <h2 className="font-medium">Select a class to manage its timetable</h2>
          <p className="mt-1 text-sm text-black/50 dark:text-white/50">
            Choose a class from the dropdown above to configure Day Orders 1–6.
          </p>
        </div>
      ) : (
        <section className="rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-[#151619]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] bg-black/[0.02] dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <th className="px-3 py-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-black/40 dark:text-white/40">
                    Period
                  </th>
                  {DAY_ORDERS.map((d) => (
                    <th
                      key={d.value}
                      className="px-3 py-3 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-black/40 dark:text-white/40"
                    >
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map((period) => (
                  <tr
                    key={period}
                    className="border-b border-black/[0.05] dark:border-white/[0.06]"
                  >
                    <td className="px-3 py-4 font-semibold text-black/70 dark:text-white/70">
                      Period {period}
                    </td>
                    {DAY_ORDERS.map((d) => {
                      const entry = grid.get(gridKey(d.value, period));
                      const subj = subjects.find((s) => s._id === entry?.subject);
                      const teacher = staff.find((s) => s._id === entry?.staff);
                      return (
                        <td
                          key={d.value}
                          onClick={() => openSlotEditor(d.value, period)}
                          className="h-20 cursor-pointer border-l border-black/[0.04] px-2 py-2 text-center transition hover:bg-black/[0.03] dark:border-white/[0.05] dark:hover:bg-white/[0.04]"
                        >
                          {entry ? (
                            <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-black/[0.04] p-2 dark:bg-white/[0.06]">
                              <span className="rounded-md bg-black px-2 py-0.5 text-[10px] font-bold text-white dark:bg-white dark:text-black">
                                {subj?.code || subj?.name || "SUBJ"}
                              </span>
                              <span className="text-[10px] font-medium text-black/70 dark:text-white/70">
                                {teacher?.name || "Faculty"}
                              </span>
                              <span className="text-[9px] text-black/45 dark:text-white/45">
                                {entry.startTime}–{entry.endTime}
                                {entry.classroom ? ` · ${entry.classroom}` : ""}
                              </span>
                            </div>
                          ) : (
                            <span className="text-black/20 dark:text-white/20">+ Add</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={saving || grid.size === 0}
              onClick={handleSave}
              className="rounded-xl border border-black/[0.12] px-5 py-2.5 text-xs font-semibold transition hover:bg-black/[0.04] disabled:opacity-40 dark:border-white/[0.12]"
            >
              {saving ? "Saving…" : "Save Draft"}
            </button>
            {timetable?._id && (
              <button
                type="button"
                disabled={saving}
                onClick={handlePublish}
                className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-40 dark:bg-white dark:text-black"
              >
                {timetable.status === "published" ? "Re-publish Timetable" : "Publish Timetable"}
              </button>
            )}
          </div>
        </section>
      )}

      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveSlot}
            className="w-full max-w-md space-y-4 rounded-2xl border border-black/[0.08] bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-[#151619]"
          >
            <h3 className="text-base font-bold">
              Day Order {editingSlot.dayOrder} · Period {editingSlot.period}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                Subject
              </label>
              <select
                required
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
              >
                <option value="">Select subject</option>
                {classSubjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                Faculty
              </label>
              <select
                required
                value={slotStaff}
                onChange={(e) => setSlotStaff(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
              >
                <option value="">Select staff</option>
                {staff.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  End Time
                </label>
                <input
                  type="time"
                  required
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                Classroom (optional)
              </label>
              <input
                type="text"
                value={slotRoom}
                onChange={(e) => setSlotRoom(e.target.value)}
                placeholder="e.g. Room 204 / CS Lab"
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs dark:border-white/[0.1] dark:bg-[#1c1e22]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {grid.has(gridKey(editingSlot.dayOrder, editingSlot.period)) ? (
                <button
                  type="button"
                  onClick={clearSlot}
                  className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 dark:border-red-500/20 dark:text-red-400"
                >
                  Clear Slot
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="rounded-xl border border-black/[0.1] px-4 py-2 text-xs font-semibold dark:border-white/[0.1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  Apply
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
