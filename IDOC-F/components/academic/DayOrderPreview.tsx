"use client";

import { ArrowRight, CalendarOff, CheckCircle2, Sparkles } from "lucide-react";
import { formatShortISTDate, WEEKDAY_NAMES_SHORT } from "@/lib/dateUtils";
import type { DayOrderPreviewItem } from "@/types/academic";

interface DayOrderPreviewProps {
  preview: DayOrderPreviewItem[];
  loading?: boolean;
  error?: string | null;
}

export default function DayOrderPreview({
  preview,
  loading = false,
  error = null,
}: DayOrderPreviewProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
      >
        {error}
      </div>
    );
  }

  if (!preview.length) {
    return (
      <div className="rounded-2xl border border-dashed border-black/15 p-6 text-center text-xs text-black/50 dark:border-white/15 dark:text-white/50">
        Click &ldquo;Preview Rotation&rdquo; to verify the calculated day-order sequence from the backend.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {preview.map((item) => {
        const isHoliday = !item.isWorkingDay;
        const isSpecial = item.status === "SPECIAL_WORKING";

        return (
          <div
            key={item.date}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              isHoliday
                ? "border-red-200/70 bg-red-50/60 dark:border-red-500/20 dark:bg-red-500/[0.08]"
                : isSpecial
                  ? "border-blue-200/70 bg-blue-50/60 dark:border-blue-500/20 dark:bg-blue-500/[0.08]"
                  : "border-black/[0.06] bg-black/[0.015] dark:border-white/[0.07] dark:bg-white/[0.03]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isHoliday ? (
                <CalendarOff className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden="true" />
              ) : isSpecial ? (
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold text-black dark:text-white">
                  {formatShortISTDate(item.date)} ({WEEKDAY_NAMES_SHORT[item.weekday]})
                </p>
                <p className="text-[11px] text-black/50 dark:text-white/50">
                  {item.holidayName || item.eventName || item.reason}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ArrowRight className="h-3.5 w-3.5 text-black/30 dark:text-white/30" aria-hidden="true" />
              {item.isWorkingDay && item.dayOrder ? (
                <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                  Day Order {item.dayOrder}
                </span>
              ) : (
                <span className="rounded-lg bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:text-red-300">
                  Skipped (Holiday)
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
