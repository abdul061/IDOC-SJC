import { apiClient } from "@/lib/apiClient";
import type {
  AcademicEventItem,
  DayInfo,
  MonthCalendarResponse,
  TodayTimetableResponse,
} from "@/types/academic";

export const CALENDAR_INVALIDATE_EVENT = "idoc:calendar-updated";

export function notifyCalendarUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CALENDAR_INVALIDATE_EVENT));
  }
}

export const academicCalendarService = {
  async getCurrentDayOrder(params?: {
    date?: string;
    academicYear?: string;
  }): Promise<DayInfo> {
    const qs = new URLSearchParams();
    if (params?.date) qs.set("date", params.date);
    if (params?.academicYear) qs.set("academicYear", params.academicYear);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiClient(`/api/academic/day-order${query}`, { method: "GET" });
  },

  async getAcademicCalendarByDate(params: {
    date: string;
    academicYear?: string;
  }): Promise<DayInfo> {
    const qs = new URLSearchParams();
    qs.set("date", params.date);
    if (params.academicYear) qs.set("academicYear", params.academicYear);
    return apiClient(`/api/academic/academic-calendar-by-date?${qs.toString()}`, {
      method: "GET",
    });
  },

  async getMonthCalendar(params: {
    year: number;
    month: number;
    academicYear?: string;
  }): Promise<MonthCalendarResponse> {
    const qs = new URLSearchParams();
    qs.set("year", String(params.year));
    qs.set("month", String(params.month));
    if (params.academicYear) qs.set("academicYear", params.academicYear);
    return apiClient(`/api/academic/calendar/month?${qs.toString()}`, {
      method: "GET",
    });
  },

  async getUpcomingEvents(params?: {
    academicYear?: string;
    from?: string;
    limit?: number;
  }): Promise<AcademicEventItem[]> {
    const qs = new URLSearchParams();
    if (params?.academicYear) qs.set("academicYear", params.academicYear);
    if (params?.from) qs.set("from", params.from);
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    const res = await apiClient(`/api/academic/calendar/events${query}`, {
      method: "GET",
    });
    return res.events || [];
  },

  async getTodayTimetable(params?: {
    date?: string;
    academicYear?: string;
    classId?: string;
  }): Promise<TodayTimetableResponse> {
    const qs = new URLSearchParams();
    if (params?.date) qs.set("date", params.date);
    if (params?.academicYear) qs.set("academicYear", params.academicYear);
    if (params?.classId) qs.set("classId", params.classId);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiClient(`/api/academic/today-timetable${query}`, {
      method: "GET",
    });
  },
};
