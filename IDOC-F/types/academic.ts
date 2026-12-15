export type CalendarDayStatus = "WORKING" | "HOLIDAY" | "SPECIAL_WORKING";

export interface DayInfo {
  date: string;
  weekday: number;
  status: CalendarDayStatus;
  isWorkingDay: boolean;
  dayOrder: number | null;
  totalDayOrders?: number;
  academicYear: string;
  reason: string;
  eventName?: string;
  holidayName?: string;
  description?: string;
  category?: string;
  entryId?: string | null;
  calendarId?: string | null;
  isOverride?: boolean;
  isDefaultWorkingWeekday?: boolean;
  hasActiveDayOrderSettings?: boolean;
  timezone?: string;
  message?: string;
}

export interface MonthCalendarDay {
  date: string;
  weekday: number;
  status: CalendarDayStatus;
  isWorkingDay: boolean;
  isOverride: boolean;
  isDefaultWorkingWeekday: boolean;
  entryId: string | null;
  title: string;
  eventName: string;
  holidayName: string;
  reason: string;
  description: string;
  category: string;
  dayOrder: number | null;
  totalDayOrders: number;
}

export interface DayOrderSettingsRecord {
  _id?: string;
  academicYear: string;
  startingDate: string;
  startingDayOrder: number;
  totalDayOrders: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface InstitutionCalendarInfo {
  _id: string | null;
  academicYear: string;
  semesterStart: string | null;
  semesterEnd: string | null;
  workingWeekdays: number[];
  published: boolean;
  timezone: string;
}

export interface MonthCalendarResponse {
  success: boolean;
  academicYear: string;
  year: number;
  month: number;
  timezone: string;
  calendar: InstitutionCalendarInfo;
  dayOrderSettings: DayOrderSettingsRecord | null;
  days: MonthCalendarDay[];
}

export interface AcademicEventItem {
  _id: string;
  date: string;
  dateKey: string;
  status: CalendarDayStatus;
  kind: string;
  title: string;
  eventName: string;
  holidayName: string;
  reason: string;
  description: string;
  category: string;
  dayOrder?: number | null;
  daysRemaining?: number;
}

export interface DayOrderPreviewItem {
  date: string;
  weekday: number;
  status: CalendarDayStatus;
  isWorkingDay: boolean;
  dayOrder: number | null;
  reason: string;
  eventName?: string;
  holidayName?: string;
}

export interface TodayTimetableEntry {
  _id: string;
  weekday: number;
  dayOrder?: number | null;
  period: number;
  startTime: string;
  endTime: string;
  subject?: { _id: string; name: string; code: string } | string;
  staff?: { _id: string; name: string } | string;
  classroom?: string;
  classId?: string | null;
  className?: string;
  section?: string;
  courseName?: string;
}

export interface TodayTimetableResponse {
  success: boolean;
  profileMissing?: boolean;
  date: string;
  academicYear: string;
  dayOrder: number | null;
  totalDayOrders?: number;
  status: CalendarDayStatus;
  isWorkingDay: boolean;
  reason: string;
  eventName?: string;
  holidayName?: string;
  description?: string;
  classInfo?: {
    _id: string;
    name: string;
    section?: string;
    academicYear?: string;
    semester?: number;
    year?: number;
    course?: { _id?: string; name: string; code?: string };
  } | null;
  classes?: Array<{
    _id: string;
    name: string;
    section?: string;
    academicYear?: string;
    semester?: number;
  }>;
  section?: string | null;
  hasTimetable: boolean;
  entries: TodayTimetableEntry[];
  message?: string;
}

export interface AdminDashboardStats {
  success: boolean;
  academicYear: string;
  today: string;
  currentDayOrder: number | null;
  todayStatus: CalendarDayStatus;
  isWorkingDay: boolean;
  todayReason: string;
  todayEventName?: string;
  todayHolidayName?: string;
  totalWorkingDays: number;
  totalHolidays: number;
  explicitHolidaysCount: number;
  specialWorkingDaysCount: number;
  upcomingEventsCount: number;
  upcomingEvents: AcademicEventItem[];
  dayOrderSettings: DayOrderSettingsRecord | null;
  calendar: InstitutionCalendarInfo | null;
  counts?: {
    classes: number;
    courses: number;
    subjects: number;
    publishedTimetables: number;
  };
}
