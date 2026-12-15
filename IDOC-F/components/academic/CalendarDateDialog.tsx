"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Sparkles, Trash2, X, XCircle } from "lucide-react";
import { formatISTDate } from "@/lib/dateUtils";
import { adminAcademicService } from "@/services/admin";
import { useToast } from "@/components/toast/ToastContext";
import type { CalendarDayStatus, MonthCalendarDay } from "@/types/academic";

interface CalendarDateDialogProps {
  day: MonthCalendarDay | null;
  academicYear: string;
  editable?: boolean;
  onUpdated?: () => void;
  onClose?: () => void;
}

export default function CalendarDateDialog({
  day,
  academicYear,
  editable = false,
  onUpdated,
  onClose,
}: CalendarDateDialogProps) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<CalendarDayStatus>(day?.status || "WORKING");
  const [eventName, setEventName] = useState(day?.eventName || "");
  const [holidayName, setHolidayName] = useState(day?.holidayName || "");
  const [reason, setReason] = useState(day?.isOverride ? day.reason || "" : "");
  const [description, setDescription] = useState(day?.description || "");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!day) {
    return (
      <aside className="rounded-2xl border border-dashed border-black/15 bg-black/[0.015] p-6 text-center dark:border-white/15 dark:bg-white/[0.02]">
        <Calendar className="mx-auto h-7 w-7 text-black/30 dark:text-white/30" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-black dark:text-white">
          Select a date
        </p>
        <p className="mt-1 text-xs text-black/50 dark:text-white/50">
          {editable
            ? "Click any date on the calendar to view its day order or declare a holiday, working day, or special working day."
            : "Click any date on the calendar to inspect its working status, day order, and event details."}
        </p>
      </aside>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editable) return;

    if (status === "HOLIDAY" && !holidayName.trim() && !reason.trim()) {
      showToast({
        type: "error",
        title: "Missing holiday details",
        message: "Please provide a holiday name or reason.",
      });
      return;
    }

    try {
      setSaving(true);
      const payload = {
        date: day.date,
        status,
        academicYear,
        eventName: eventName.trim(),
        holidayName: holidayName.trim(),
        reason: reason.trim(),
        description: description.trim(),
      };

      if (day.entryId) {
        await adminAcademicService.updateCalendarEntry(day.entryId, payload);
      } else {
        await adminAcademicService.createCalendarEntry(payload);
      }

      showToast({
        type: "success",
        title: "Calendar updated",
        message: `${formatISTDate(day.date, { month: "short", day: "numeric", year: "numeric" })} saved as ${status.replace("_", " ")}.`,
      });
      onUpdated?.();
    } catch (err) {
      showToast({
        type: "error",
        title: "Failed to save calendar entry",
        message: err instanceof Error ? err.message : "Could not save changes",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editable || !day.entryId) return;
    try {
      setSaving(true);
      await adminAcademicService.deleteCalendarEntry(day.entryId);
      showToast({
        type: "success",
        title: "Entry deleted",
        message: `${day.date} has been reverted to the default weekly schedule.`,
      });
      setConfirmDelete(false);
      onUpdated?.();
    } catch (err) {
      showToast({
        type: "error",
        title: "Failed to delete entry",
        message: err instanceof Error ? err.message : "Could not delete entry",
      });
    } finally {
      setSaving(false);
    }
  };

  const StatusBadgeIcon =
    day.status === "HOLIDAY"
      ? XCircle
      : day.status === "SPECIAL_WORKING"
        ? Sparkles
        : CheckCircle2;

  return (
    <aside className="rounded-2xl border border-black/[0.08] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#151619]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/45 dark:text-white/45">
            Selected Date
          </p>
          <h4 className="mt-1 text-base font-bold text-black dark:text-white">
            {formatISTDate(day.date)}
          </h4>
          <p className="mt-0.5 font-mono text-xs text-black/45 dark:text-white/45">
            {day.date}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-black/40 hover:bg-black/[0.05] hover:text-black dark:text-white/40 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Summary metrics */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-black/[0.06] bg-black/[0.02] p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-black/45 dark:text-white/45">
            Status
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-black dark:text-white">
            <StatusBadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {day.status === "SPECIAL_WORKING"
              ? "Special Working"
              : day.status === "HOLIDAY"
                ? "Holiday"
                : "Working Day"}
          </p>
        </div>

        <div className="rounded-xl border border-black/[0.06] bg-black/[0.02] p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-black/45 dark:text-white/45">
            Day Order
          </p>
          <p className="mt-1 text-xs font-bold text-black dark:text-white">
            {day.isWorkingDay && day.dayOrder
              ? `Day Order ${day.dayOrder}`
              : "No Day Order"}
          </p>
        </div>
      </div>

      {!editable ? (
        <div className="mt-4 space-y-3 text-sm">
          {day.holidayName && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-black/40 dark:text-white/40">
                Holiday
              </p>
              <p className="mt-0.5 font-semibold text-red-700 dark:text-red-300">
                {day.holidayName}
              </p>
            </div>
          )}
          {day.eventName && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-black/40 dark:text-white/40">
                Event
              </p>
              <p className="mt-0.5 font-semibold text-purple-700 dark:text-purple-300">
                {day.eventName}
              </p>
            </div>
          )}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-black/40 dark:text-white/40">
              Reason
            </p>
            <p className="mt-0.5 text-xs text-black/75 dark:text-white/75">
              {day.reason || (day.isWorkingDay ? "Regular working day" : "Weekly holiday")}
            </p>
          </div>
          {day.description && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-black/40 dark:text-white/40">
                Description
              </p>
              <p className="mt-0.5 text-xs leading-5 text-black/65 dark:text-white/65">
                {day.description}
              </p>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-5 space-y-3.5 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-black/50 dark:text-white/50">
              Date Status
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  ["WORKING", "Working"],
                  ["HOLIDAY", "Holiday"],
                  ["SPECIAL_WORKING", "Special"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    status === value
                      ? value === "HOLIDAY"
                        ? "border-red-600 bg-red-600 text-white"
                        : value === "SPECIAL_WORKING"
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-emerald-600 bg-emerald-600 text-white"
                      : "border-black/[0.08] bg-black/[0.02] text-black/70 hover:bg-black/[0.05] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/70"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {status === "HOLIDAY" ? (
            <div>
              <label
                htmlFor="cal-holiday-name"
                className="block text-[11px] font-semibold text-black/60 dark:text-white/60"
              >
                Holiday Name
              </label>
              <input
                id="cal-holiday-name"
                type="text"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                placeholder="e.g. Christmas"
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="cal-event-name"
                className="block text-[11px] font-semibold text-black/60 dark:text-white/60"
              >
                Event Name (optional)
              </label>
              <input
                id="cal-event-name"
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder={
                  status === "SPECIAL_WORKING"
                    ? "e.g. Special Saturday Classes"
                    : "e.g. Guest Lecture / Seminar"
                }
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="cal-reason"
              className="block text-[11px] font-semibold text-black/60 dark:text-white/60"
            >
              Reason
            </label>
            <input
              id="cal-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                status === "HOLIDAY"
                  ? "Institution holiday"
                  : status === "SPECIAL_WORKING"
                    ? "Academic compensation"
                    : "Academic event or regular classes"
              }
              className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="cal-description"
              className="block text-[11px] font-semibold text-black/60 dark:text-white/60"
            >
              Description
            </label>
            <textarea
              id="cal-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional institutional instructions..."
              className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/90"
            >
              {saving
                ? "Saving..."
                : day.entryId
                  ? "Update Entry"
                  : "Save Entry"}
            </button>

            {day.entryId && !confirmDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete calendar entry"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {confirmDelete && day.entryId && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs dark:border-red-500/20 dark:bg-red-500/10">
              <p className="font-semibold text-red-800 dark:text-red-200">
                Delete this calendar entry?
              </p>
              <p className="mt-0.5 text-red-700/80 dark:text-red-300/80">
                Future day orders will automatically recalculate.
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-black/10 bg-white px-3 py-1.5 font-semibold text-black dark:border-white/10 dark:bg-white/10 dark:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </aside>
  );
}
