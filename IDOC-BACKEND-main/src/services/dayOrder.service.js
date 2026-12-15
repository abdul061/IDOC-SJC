const AcademicCalendar = require("../models/AcademicCalendar");
const CalendarException = require("../models/CalendarException");
const DayOrderSettings = require("../models/DayOrderSettings");
const {
  TIMEZONE,
  toDateKey,
  todayIST,
  toUtcMidnight,
  addDays,
  weekdayOf,
  monthDateKeys,
  currentAcademicYear,
} = require("../utils/academicDate");

const DEFAULT_WORKING_WEEKDAYS = [1, 2, 3, 4, 5];

function statusToKind(status) {
  switch (String(status || "").toUpperCase()) {
    case "HOLIDAY":
      return "holiday";
    case "SPECIAL_WORKING":
      return "special-working-day";
    case "WORKING":
    default:
      return "working-day";
  }
}

function normalizeEntryStatus(entry) {
  if (!entry) return "WORKING";
  if (entry.status && ["WORKING", "HOLIDAY", "SPECIAL_WORKING"].includes(entry.status)) {
    return entry.status;
  }
  switch (entry.kind) {
    case "holiday":
      return "HOLIDAY";
    case "special-working-day":
      return "SPECIAL_WORKING";
    case "working-day":
    default:
      return "WORKING";
  }
}

function resolveDateStatusPure(dateKey, { workingWeekdays = DEFAULT_WORKING_WEEKDAYS, exceptionsMap = new Map() } = {}) {
  const key = toDateKey(dateKey);
  const weekday = weekdayOf(key);
  const exception = exceptionsMap.get(key) || null;

  if (exception) {
    const status = normalizeEntryStatus(exception);
    const isWorkingDay = status === "WORKING" || status === "SPECIAL_WORKING";
    const eventName =
      exception.eventName ||
      (status !== "HOLIDAY" ? exception.title : "") ||
      "";
    const holidayName =
      exception.holidayName ||
      (status === "HOLIDAY" ? exception.title : "") ||
      "";
    const defaultReason =
      status === "HOLIDAY"
        ? "Institutional holiday"
        : status === "SPECIAL_WORKING"
          ? "Special working day"
          : "Regular working day";
    const reason = exception.reason || exception.title || defaultReason;
    const category =
      exception.category ||
      (status === "HOLIDAY"
        ? "holiday"
        : status === "SPECIAL_WORKING"
          ? "special-working"
          : eventName
            ? "academic-event"
            : "working");

    return {
      date: key,
      weekday,
      status,
      isWorkingDay,
      isOverride: true,
      isDefaultWorkingWeekday: Array.isArray(workingWeekdays) && workingWeekdays.includes(weekday),
      entryId: exception._id ? String(exception._id) : null,
      title: exception.title || eventName || holidayName || reason,
      eventName,
      holidayName,
      reason,
      description: exception.description || "",
      category,
    };
  }

  const isDefaultWorking = Array.isArray(workingWeekdays)
    ? workingWeekdays.includes(weekday)
    : false;
  const status = isDefaultWorking ? "WORKING" : "HOLIDAY";

  return {
    date: key,
    weekday,
    status,
    isWorkingDay: isDefaultWorking,
    isOverride: false,
    isDefaultWorkingWeekday: isDefaultWorking,
    entryId: null,
    title: "",
    eventName: "",
    holidayName: "",
    reason: isDefaultWorking ? "Regular working day" : "Weekly non-working day",
    description: "",
    category: isDefaultWorking ? "regular" : "weekly-off",
  };
}

function calculateDayOrderPure(
  targetDateKey,
  { settings, workingWeekdays = DEFAULT_WORKING_WEEKDAYS, exceptionsMap = new Map() }
) {
  const key = toDateKey(targetDateKey);
  if (!key) {
    return {
      date: null,
      weekday: null,
      status: "HOLIDAY",
      isWorkingDay: false,
      dayOrder: null,
      totalDayOrders: 6,
      reason: "Invalid date",
    };
  }

  const dayStatus = resolveDateStatusPure(key, { workingWeekdays, exceptionsMap });

  if (!settings || !settings.isActive) {
    return {
      ...dayStatus,
      dayOrder: null,
      totalDayOrders: Number(settings?.totalDayOrders) || 6,
    };
  }

  const startKey = toDateKey(settings.startingDateKey || settings.startingDate);
  if (!startKey || key < startKey) {
    return {
      ...dayStatus,
      dayOrder: null,
      totalDayOrders: Number(settings.totalDayOrders) || 6,
    };
  }

  if (!dayStatus.isWorkingDay) {
    return {
      ...dayStatus,
      dayOrder: null,
      totalDayOrders: Number(settings.totalDayOrders) || 6,
    };
  }

  let workingDaysElapsed = 0;
  let cursor = addDays(startKey, 1);
  while (cursor && cursor <= key) {
    const cursorStatus = resolveDateStatusPure(cursor, { workingWeekdays, exceptionsMap });
    if (cursorStatus.isWorkingDay) {
      workingDaysElapsed += 1;
    }
    cursor = addDays(cursor, 1);
  }

  const totalDayOrders = Number(settings.totalDayOrders) || 6;
  const startingOrder = Number(settings.startingDayOrder);
  const dayOrder = ((startingOrder - 1 + workingDaysElapsed) % totalDayOrders) + 1;

  return {
    ...dayStatus,
    dayOrder,
    totalDayOrders,
    workingDaysElapsed,
  };
}

function buildDayOrderRangePure(
  fromKey,
  toKey,
  { settings, workingWeekdays = DEFAULT_WORKING_WEEKDAYS, exceptionsMap = new Map() }
) {
  const start = toDateKey(fromKey);
  const end = toDateKey(toKey);
  if (!start || !end || end < start) return [];

  const totalDayOrders = Number(settings?.totalDayOrders) || 6;
  const hasActiveSettings = Boolean(settings && settings.isActive);
  const configStartKey = hasActiveSettings
    ? toDateKey(settings.startingDateKey || settings.startingDate)
    : null;

  let workingDaysElapsed = 0;
  if (hasActiveSettings && configStartKey && start > configStartKey) {
    let preCursor = addDays(configStartKey, 1);
    while (preCursor && preCursor < start) {
      if (resolveDateStatusPure(preCursor, { workingWeekdays, exceptionsMap }).isWorkingDay) {
        workingDaysElapsed += 1;
      }
      preCursor = addDays(preCursor, 1);
    }
  }

  const days = [];
  let cursor = start;
  while (cursor && cursor <= end) {
    const statusInfo = resolveDateStatusPure(cursor, { workingWeekdays, exceptionsMap });
    let dayOrder = null;

    if (hasActiveSettings && configStartKey && cursor >= configStartKey) {
      if (cursor > configStartKey && statusInfo.isWorkingDay) {
        workingDaysElapsed += 1;
      }
      if (statusInfo.isWorkingDay) {
        const startingOrder = Number(settings.startingDayOrder);
        dayOrder = ((startingOrder - 1 + workingDaysElapsed) % totalDayOrders) + 1;
      }
    }

    days.push({
      ...statusInfo,
      dayOrder,
      totalDayOrders,
    });

    cursor = addDays(cursor, 1);
  }

  return days;
}

async function resolveActiveSettings(academicYear) {
  if (academicYear) {
    return DayOrderSettings.findOne({ academicYear: String(academicYear).trim(), isActive: true }).lean();
  }
  return DayOrderSettings.findOne({ isActive: true }).sort({ updatedAt: -1 }).lean();
}

async function getInstitutionCalendar(academicYear, { includeUnpublished = false } = {}) {
  const baseFilter = {
    department: null,
    ...(includeUnpublished ? {} : { published: true }),
  };

  if (academicYear) {
    const exact = await AcademicCalendar.findOne({
      ...baseFilter,
      academicYear: String(academicYear).trim(),
    })
      .sort({ updatedAt: -1 })
      .lean();
    if (exact) return exact;
  }

  return AcademicCalendar.findOne(baseFilter).sort({ updatedAt: -1 }).lean();
}

async function buildExceptionsMap(calendarId, fromKey, toKey, { includeUnpublished = false } = {}) {
  const map = new Map();
  if (!calendarId) return map;

  const query = {
    calendar: calendarId,
    section: null,
    cancelledAt: null,
    ...(includeUnpublished ? {} : { published: true }),
  };

  if (fromKey || toKey) {
    const dateFilter = {};
    if (fromKey) {
      dateFilter.$gte = new Date(toUtcMidnight(fromKey).getTime() - 12 * 3600 * 1000);
    }
    if (toKey) {
      dateFilter.$lte = new Date(toUtcMidnight(toKey).getTime() + 24 * 3600 * 1000);
    }
    query.date = dateFilter;
  }

  const rows = await CalendarException.find(query)
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean();

  for (const row of rows) {
    const key = row.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(row.dateKey)
      ? row.dateKey
      : toDateKey(row.date);
    if (!key) continue;
    if (fromKey && key < fromKey) continue;
    if (toKey && key > toKey) continue;
    if (!map.has(key)) {
      map.set(key, { ...row, dateKey: key });
    }
  }

  return map;
}

async function resolveDayInfo(dateInput, { academicYear, settingsOverride = null, includeUnpublished = false } = {}) {
  const dateKey = toDateKey(dateInput) || todayIST();
  const settings = settingsOverride || (await resolveActiveSettings(academicYear));
  const effectiveYear =
    (academicYear && String(academicYear).trim()) ||
    settings?.academicYear ||
    currentAcademicYear(dateKey);

  const calendar = await getInstitutionCalendar(effectiveYear, { includeUnpublished });
  const workingWeekdays = calendar?.workingWeekdays || DEFAULT_WORKING_WEEKDAYS;

  const configStartKey = settings
    ? toDateKey(settings.startingDateKey || settings.startingDate)
    : null;
  const minKey = configStartKey && configStartKey < dateKey ? configStartKey : dateKey;
  const maxKey = configStartKey && configStartKey > dateKey ? configStartKey : dateKey;

  const exceptionsMap = calendar
    ? await buildExceptionsMap(calendar._id, minKey, maxKey, { includeUnpublished })
    : new Map();

  const calculated = calculateDayOrderPure(dateKey, {
    settings,
    workingWeekdays,
    exceptionsMap,
  });

  return {
    ...calculated,
    academicYear: effectiveYear,
    timezone: TIMEZONE,
    calendarId: calendar?._id ? String(calendar._id) : null,
    workingWeekdays,
    hasActiveDayOrderSettings: Boolean(settings && settings.isActive),
  };
}

async function resolveMonthCalendar({ year, month, academicYear, includeUnpublished = false } = {}) {
  const todayKey = todayIST();
  const [defaultYear, defaultMonth] = todayKey.split("-").map(Number);
  const y = Number(year) || defaultYear;
  const m = Number(month) || defaultMonth;
  const keys = monthDateKeys(y, m);
  const firstKey = keys[0];
  const lastKey = keys[keys.length - 1];

  const settings = await resolveActiveSettings(academicYear);
  const effectiveYear =
    (academicYear && String(academicYear).trim()) ||
    settings?.academicYear ||
    currentAcademicYear(firstKey);

  const calendar = await getInstitutionCalendar(effectiveYear, { includeUnpublished });
  const workingWeekdays = calendar?.workingWeekdays || DEFAULT_WORKING_WEEKDAYS;

  const configStartKey = settings
    ? toDateKey(settings.startingDateKey || settings.startingDate)
    : null;
  const minKey = configStartKey && configStartKey < firstKey ? configStartKey : firstKey;
  const maxKey = lastKey;

  const exceptionsMap = calendar
    ? await buildExceptionsMap(calendar._id, minKey, maxKey, { includeUnpublished })
    : new Map();

  const days = buildDayOrderRangePure(firstKey, lastKey, {
    settings,
    workingWeekdays,
    exceptionsMap,
  });

  return {
    academicYear: effectiveYear,
    year: y,
    month: m,
    timezone: TIMEZONE,
    calendar: calendar
      ? {
          _id: String(calendar._id),
          academicYear: calendar.academicYear,
          semesterStart: toDateKey(calendar.semesterStart),
          semesterEnd: toDateKey(calendar.semesterEnd),
          workingWeekdays: calendar.workingWeekdays,
          published: calendar.published,
          timezone: calendar.timezone || TIMEZONE,
        }
      : {
          _id: null,
          academicYear: effectiveYear,
          semesterStart: null,
          semesterEnd: null,
          workingWeekdays,
          published: true,
          timezone: TIMEZONE,
        },
    dayOrderSettings: settings
      ? {
          _id: String(settings._id),
          academicYear: settings.academicYear,
          startingDate: toDateKey(settings.startingDateKey || settings.startingDate),
          startingDayOrder: settings.startingDayOrder,
          totalDayOrders: settings.totalDayOrders || 6,
          isActive: settings.isActive,
        }
      : null,
    days,
  };
}

module.exports = {
  DEFAULT_WORKING_WEEKDAYS,
  statusToKind,
  normalizeEntryStatus,
  resolveDateStatusPure,
  calculateDayOrderPure,
  buildDayOrderRangePure,
  resolveActiveSettings,
  getInstitutionCalendar,
  buildExceptionsMap,
  resolveDayInfo,
  resolveMonthCalendar,
};
