import { apiClient } from "@/lib/apiClient";

export type WorkingDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface AcademicCalendar {
  _id: string;
  academicYear: string;
  semesterStart: string;
  semesterEnd: string;
  workingWeekdays: WorkingDay[];
  timezone: string;
  published: boolean;
  department?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCalendarInput {
  academicYear: string;
  semesterStart: string;
  semesterEnd: string;
  workingWeekdays?: WorkingDay[];
  timezone?: string;
  department?: string;
}

export interface CalendarException {
  _id: string;
  date: string;
  title: string;
  description: string;
  kind: "holiday" | "special-working-day";
  section?: string | null;
  published: boolean;
  cancelledAt?: string | null;
  createdBy?: string;
  createdAt?: string;
}

export interface CreateExceptionInput {
  date: string;
  title: string;
  description?: string;
  calendarId: string;
  kind: "holiday" | "special-working-day";
  section?: string | null;
}

export interface DayStatus {
  date: string;
  isWorkingDay: boolean;
  reason: string;
  calendarId?: string;
  exception?: CalendarException | null;
}

export interface TimetableEntry {
  _id?: string;
  weekday: number;
  dayOrder?: number | null;
  period: number;
  startTime: string;
  endTime: string;
  subject: string;
  staff: string;
  classroom?: string;
}

export interface Timetable {
  _id?: string;
  class: string;
  academicYear: string;
  semester: number;
  entries: TimetableEntry[];
  status: "draft" | "published";
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveTimetableInput {
  classId: string;
  academicYear: string;
  semester: number;
  entries: TimetableEntry[];
}

export interface TimetableResponse {
  success: boolean;
  timetable?: Timetable;
  conflicts?: string[];
  message?: string;
}

export const calendarService = {
  /* =======================================================
     ACADEMIC CALENDAR - WORKING DAYS
     ======================================================= */

  async getCalendars(
    params?: { departmentId?: string }
  ): Promise<AcademicCalendar[]> {
    const query = params?.departmentId
      ? `?departmentId=${encodeURIComponent(params.departmentId)}`
      : "";
    const data = (await apiClient(
      `/api/academic/calendars${query}`,
      { method: "GET" }
    )) as { success: boolean; calendars: AcademicCalendar[]; message?: string };
    if (!data.success) throw new Error(data.message || "Failed to load calendars");
    return data.calendars;
  },

  async createCalendar(input: CreateCalendarInput): Promise<AcademicCalendar> {
    const data = (await apiClient(
      "/api/academic/calendars",
      { method: "POST", body: JSON.stringify(input) }
    )) as { success: boolean; calendar: AcademicCalendar; message?: string };
    if (!data.success) throw new Error(data.message || "Could not create calendar");
    return data.calendar;
  },

  async publishCalendar(calendarId: string): Promise<AcademicCalendar> {
    const data = (await apiClient(
      `/api/academic/calendars/${calendarId}/publish`,
      { method: "POST" }
    )) as { success: boolean; calendar: AcademicCalendar; message?: string };
    if (!data.success) throw new Error(data.message || "Could not publish calendar");
    return data.calendar;
  },

  /* =======================================================
     CALENDAR EXCEPTIONS - HOLIDAYS / SPECIAL DAYS
     ======================================================= */

  async getExceptions(
    params?: { calendarId?: string; from?: string; to?: string }
  ): Promise<CalendarException[]> {
    const qs = new URLSearchParams();
    if (params?.calendarId) qs.set("calendarId", params.calendarId);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    const query = qs.toString() ? `?${qs.toString()}` : "";
    const data = (await apiClient(
      `/api/academic/exceptions${query}`,
      { method: "GET" }
    )) as { success: boolean; exceptions: CalendarException[]; message?: string };
    if (!data.success) throw new Error(data.message || "Failed to load exceptions");
    return data.exceptions;
  },

  async addException(input: CreateExceptionInput): Promise<CalendarException> {
    const data = (await apiClient(
      "/api/academic/exceptions",
      { method: "POST", body: JSON.stringify(input) }
    )) as { success: boolean; exception: CalendarException; message?: string };
    if (!data.success) throw new Error(data.message || "Could not add exception");
    return data.exception;
  },

  async publishException(exceptionId: string): Promise<CalendarException> {
    const data = (await apiClient(
      `/api/academic/exceptions/${exceptionId}/publish`,
      { method: "POST" }
    )) as { success: boolean; exception: CalendarException; message?: string };
    if (!data.success) throw new Error(data.message || "Could not publish exception");
    return data.exception;
  },

  async cancelException(exceptionId: string): Promise<CalendarException> {
    const data = (await apiClient(
      `/api/academic/exceptions/${exceptionId}/cancel`,
      { method: "POST" }
    )) as { success: boolean; exception: CalendarException; message?: string };
    if (!data.success) throw new Error(data.message || "Could not cancel exception");
    return data.exception;
  },

  /* =======================================================
     DAY STATUS - IS IT A WORKING DAY?
     ======================================================= */

  async getDayStatus(date: string): Promise<DayStatus> {
    const data = (await apiClient(
      `/api/academic/day-status?date=${encodeURIComponent(date)}`,
      { method: "GET" }
    )) as { success: boolean; date: string; isWorkingDay: boolean; reason: string; calendarId?: string; exception?: CalendarException | null; message?: string };
    if (!data.success) throw new Error(data.message || "Could not get day status");
    return data;
  },

  /* =======================================================
     TIMETABLE
     ======================================================= */

  async saveTimetable(input: SaveTimetableInput): Promise<TimetableResponse> {
    const data = (await apiClient(
      "/api/academic/timetable",
      { method: "PUT", body: JSON.stringify(input) }
    )) as TimetableResponse;
    if (!data.success) throw new Error(data.message || "Could not save timetable");
    return data;
  },

  async getTimetable(classId?: string): Promise<Timetable | null> {
    const query = classId ? `?classId=${encodeURIComponent(classId)}` : "";
    const data = (await apiClient(
      `/api/academic/timetable${query}`,
      { method: "GET" }
    )) as { success: boolean; timetable: Timetable | null; message?: string };
    if (!data.success) throw new Error(data.message || "Could not fetch timetable");
    return data.timetable;
  },

  async publishTimetable(timetableId: string): Promise<Timetable> {
    const data = (await apiClient(
      `/api/academic/timetable/${timetableId}/publish`,
      { method: "POST" }
    )) as { success: boolean; timetable: Timetable; message?: string };
    if (!data.success) throw new Error(data.message || "Could not publish timetable");
    return data.timetable;
  },
};
