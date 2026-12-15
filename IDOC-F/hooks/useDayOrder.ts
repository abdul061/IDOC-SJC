"use client";

import { useCallback, useEffect, useState } from "react";
import { todayIST } from "@/lib/dateUtils";
import {
  academicCalendarService,
  CALENDAR_INVALIDATE_EVENT,
} from "@/services/academicCalendar";
import type { DayInfo, TodayTimetableResponse } from "@/types/academic";

export function useDayOrder(options?: {
  date?: string;
  academicYear?: string;
  classId?: string;
  includeTimetable?: boolean;
}) {
  const { date, academicYear, classId, includeTimetable } = options ?? {};
  const targetDate = date || todayIST();
  const [dayInfo, setDayInfo] = useState<DayInfo | null>(null);
  const [timetable, setTimetable] = useState<TodayTimetableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      if (includeTimetable) {
        const ttRes = await academicCalendarService.getTodayTimetable({
          date: targetDate,
          academicYear,
          classId,
        });
        setTimetable(ttRes);
        setDayInfo({
          date: ttRes.date,
          weekday: new Date(`${ttRes.date}T12:00:00+05:30`).getDay(),
          status: ttRes.status,
          isWorkingDay: ttRes.isWorkingDay,
          dayOrder: ttRes.dayOrder,
          totalDayOrders: ttRes.totalDayOrders,
          academicYear: ttRes.academicYear,
          reason: ttRes.reason,
          eventName: ttRes.eventName,
          holidayName: ttRes.holidayName,
          description: ttRes.description,
        });
      } else {
        const info = await academicCalendarService.getCurrentDayOrder({
          date: targetDate,
          academicYear,
        });
        setDayInfo(info);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load day order");
    } finally {
      setLoading(false);
    }
  }, [targetDate, academicYear, classId, includeTimetable]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onInvalidate = () => {
      void load();
    };
    window.addEventListener(CALENDAR_INVALIDATE_EVENT, onInvalidate);
    return () => window.removeEventListener(CALENDAR_INVALIDATE_EVENT, onInvalidate);
  }, [load]);

  return {
    dayInfo,
    timetable,
    loading,
    error,
    refresh: load,
  };
}
