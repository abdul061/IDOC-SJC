"use client";

import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { MONTH_NAMES } from "@/lib/dateUtils";

interface CalendarHeaderProps {
  year: number;
  month: number;
  academicYear?: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onYearChange?: (academicYear: string) => void;
  showAcademicYearSelector?: boolean;
}

const ACADEMIC_YEAR_OPTIONS = ["2025-2026", "2026-2027", "2027-2028"];

export default function CalendarHeader({
  year,
  month,
  academicYear,
  onPrevMonth,
  onNextMonth,
  onToday,
  onYearChange,
  showAcademicYearSelector = false,
}: CalendarHeaderProps) {
  const monthLabel = MONTH_NAMES[month - 1] || `Month ${month}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/[0.05] text-black dark:bg-white/[0.08] dark:text-white">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-bold tracking-tight text-black dark:text-white sm:text-xl">
            {monthLabel} {year}
          </h3>
          <p className="text-xs text-black/50 dark:text-white/50">
            Academic Year {academicYear || "—"} · Asia/Kolkata (IST)
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showAcademicYearSelector && onYearChange && (
          <select
            aria-label="Academic Year"
            value={academicYear || "2026-2027"}
            onChange={(e) => onYearChange(e.target.value)}
            className="rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs font-semibold text-black dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
          >
            {ACADEMIC_YEAR_OPTIONS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={onToday}
          className="rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-xs font-semibold text-black/75 transition hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/80 dark:hover:bg-white/[0.08]"
        >
          Today
        </button>

        <div className="flex items-center rounded-xl border border-black/[0.08] bg-white p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-black/70 transition hover:bg-black/[0.05] dark:text-white/70 dark:hover:bg-white/[0.08]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-black/70 transition hover:bg-black/[0.05] dark:text-white/70 dark:hover:bg-white/[0.08]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
