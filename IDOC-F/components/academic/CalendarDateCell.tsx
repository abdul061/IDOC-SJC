"use client";

import { CheckCircle2, Sparkles, Star, XCircle } from "lucide-react";
import type { MonthCalendarDay } from "@/types/academic";

interface CalendarDateCellProps {
  day: MonthCalendarDay;
  isToday: boolean;
  isSelected: boolean;
  onSelect: (day: MonthCalendarDay) => void;
}

export default function CalendarDateCell({
  day,
  isToday,
  isSelected,
  onSelect,
}: CalendarDateCellProps) {
  const dayNumber = Number(day.date.split("-")[2]);
  const hasEvent = Boolean(day.eventName && day.status !== "HOLIDAY");

  let toneClasses = "";
  let badgeLabel = "";
  let badgeClasses = "";
  let StatusIcon = CheckCircle2;

  if (day.status === "HOLIDAY") {
    toneClasses =
      "border-red-200/80 bg-red-50/70 hover:bg-red-100/70 dark:border-red-500/20 dark:bg-red-500/[0.08] dark:hover:bg-red-500/[0.15]";
    badgeLabel = day.isOverride ? "Holiday" : "Off";
    badgeClasses = "text-red-700 dark:text-red-300";
    StatusIcon = XCircle;
  } else if (day.status === "SPECIAL_WORKING") {
    toneClasses =
      "border-blue-200/80 bg-blue-50/70 hover:bg-blue-100/70 dark:border-blue-500/25 dark:bg-blue-500/[0.09] dark:hover:bg-blue-500/[0.16]";
    badgeLabel = "Special";
    badgeClasses = "text-blue-700 dark:text-blue-300";
    StatusIcon = Sparkles;
  } else if (hasEvent) {
    toneClasses =
      "border-purple-200/80 bg-purple-50/70 hover:bg-purple-100/70 dark:border-purple-500/25 dark:bg-purple-500/[0.09] dark:hover:bg-purple-500/[0.16]";
    badgeLabel = "Event";
    badgeClasses = "text-purple-700 dark:text-purple-300";
    StatusIcon = Star;
  } else {
    toneClasses =
      "border-emerald-200/70 bg-emerald-50/55 hover:bg-emerald-100/60 dark:border-emerald-500/20 dark:bg-emerald-500/[0.07] dark:hover:bg-emerald-500/[0.14]";
    badgeLabel = "Work";
    badgeClasses = "text-emerald-700 dark:text-emerald-300";
    StatusIcon = CheckCircle2;
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(day)}
      aria-label={`${day.date} ${day.status}${day.dayOrder ? ` Day Order ${day.dayOrder}` : ""}`}
      aria-pressed={isSelected}
      className={`group relative flex min-h-[76px] flex-col justify-between rounded-xl border p-2 text-left transition sm:min-h-[88px] sm:p-2.5 ${toneClasses} ${
        isToday ? "ring-2 ring-teal-600 dark:ring-teal-400" : ""
      } ${
        isSelected
          ? "ring-2 ring-black shadow-md dark:ring-white"
          : ""
      }`}
    >
      <div className="flex w-full items-start justify-between gap-1">
        <span
          className={`text-xs font-bold tabular-nums sm:text-sm ${
            isToday
              ? "inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white dark:bg-teal-400 dark:text-black"
              : "text-black dark:text-white"
          }`}
        >
          {dayNumber}
        </span>

        <span
          className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${badgeClasses}`}
          title={badgeLabel}
        >
          <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">{badgeLabel}</span>
        </span>
      </div>

      <div className="mt-1.5 space-y-0.5">
        {day.isWorkingDay && day.dayOrder ? (
          <p className="text-[10px] font-bold tracking-tight text-black/80 dark:text-white/85">
            DO {day.dayOrder}
          </p>
        ) : (
          <p className="text-[10px] font-medium text-black/45 dark:text-white/45">
            {day.status === "HOLIDAY" ? "Closed" : "—"}
          </p>
        )}

        {(day.holidayName || day.eventName) && (
          <p className="truncate text-[10px] font-medium text-black/65 dark:text-white/65">
            {day.holidayName || day.eventName}
          </p>
        )}
      </div>
    </button>
  );
}
