"use client";

import { useCallback, useEffect, useState } from "react";
import { currentYearMonthIST } from "@/lib/dateUtils";
import {
  academicCalendarService,
  CALENDAR_INVALIDATE_EVENT,
} from "@/services/academicCalendar";
import type {
  AcademicEventItem,
  MonthCalendarResponse,
} from "@/types/academic";

export function useAcademicCalendar(initialAcademicYear?: string) {
  const initialYM = currentYearMonthIST();
  const [year, setYear] = useState(initialYM.year);
  const [month, setMonth] = useState(initialYM.month);
  const [academicYear, setAcademicYear] = useState<string | undefined>(initialAcademicYear);
  const [data, setData] = useState<MonthCalendarResponse | null>(null);
  const [events, setEvents] = useState<AcademicEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [monthRes, eventsRes] = await Promise.all([
        academicCalendarService.getMonthCalendar({ year, month, academicYear }),
        academicCalendarService.getUpcomingEvents({ academicYear, limit: 12 }),
      ]);
      setData(monthRes);
      setEvents(eventsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load academic calendar");
    } finally {
      setLoading(false);
    }
  }, [year, month, academicYear]);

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

  const goPrevMonth = useCallback(() => {
    setMonth((prev) => {
      if (prev === 1) {
        setYear((y) => y - 1);
        return 12;
      }
      return prev - 1;
    });
  }, []);

  const goNextMonth = useCallback(() => {
    setMonth((prev) => {
      if (prev === 12) {
        setYear((y) => y + 1);
        return 1;
      }
      return prev + 1;
    });
  }, []);

  const goToday = useCallback(() => {
    const ym = currentYearMonthIST();
    setYear(ym.year);
    setMonth(ym.month);
  }, []);

  return {
    year,
    month,
    setYear,
    setMonth,
    academicYear: academicYear || data?.academicYear,
    setAcademicYear,
    data,
    days: data?.days || [],
    calendar: data?.calendar || null,
    dayOrderSettings: data?.dayOrderSettings || null,
    events,
    loading,
    error,
    refresh: load,
    goPrevMonth,
    goNextMonth,
    goToday,
  };
}
