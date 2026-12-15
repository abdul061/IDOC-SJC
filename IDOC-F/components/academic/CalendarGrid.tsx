"use client";

import { WEEKDAY_NAMES_SHORT } from "@/lib/dateUtils";
import type { MonthCalendarDay } from "@/types/academic";
import CalendarDateCell from "./CalendarDateCell";

interface CalendarGridProps {
  days: MonthCalendarDay[];
  todayKey: string;
  selectedDate: string | null;
  onSelectDate: (day: MonthCalendarDay) => void;
}

export default function CalendarGrid({
  days,
  todayKey,
  selectedDate,
  onSelectDate,
}: CalendarGridProps) {
  if (!days.length) {
    return (
      <div className="rounded-2xl border border-dashed border-black/15 p-10 text-center text-sm text-black/50 dark:border-white/15 dark:text-white/50">
        No calendar dates available for this month.
      </div>
    );
  }

  const leadingEmptyCount = days[0].weekday;

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-black/45 dark:text-white/45 sm:gap-2">
        {WEEKDAY_NAMES_SHORT.map((name) => (
          <div key={name} className="py-1">
            {name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            className="min-h-[76px] rounded-xl border border-transparent bg-black/[0.015] dark:bg-white/[0.015] sm:min-h-[88px]"
            aria-hidden="true"
          />
        ))}

        {days.map((day) => (
          <CalendarDateCell
            key={day.date}
            day={day}
            isToday={day.date === todayKey}
            isSelected={day.date === selectedDate}
            onSelect={onSelectDate}
          />
        ))}
      </div>
    </div>
  );
}
