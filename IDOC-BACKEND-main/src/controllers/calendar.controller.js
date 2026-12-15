const crypto = require("crypto");
const AcademicCalendar = require("../models/AcademicCalendar");
const CalendarException = require("../models/CalendarException");
const DayOrderSettings = require("../models/DayOrderSettings");
const Timetable = require("../models/Timetable");
const StudentProfile = require("../models/StudentProfile");
const SubjectAssignment = require("../models/subjectAssignment.model");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Course = require("../models/Course");
const Notification = require("../models/Notification");
const departmentAccess = require("../services/departmentAccess.service");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  TIMEZONE,
  isValidDateKey,
  toDateKey,
  todayIST,
  toUtcMidnight,
  addDays,
  diffDays,
  currentAcademicYear,
  parseAcademicYearRange,
} = require("../utils/academicDate");
const {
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
} = require("../services/dayOrder.service");

const idOf = (req) => req.user?.id || req.user?._id;
const isAdmin = (req) => req.user?.role === "admin";
const isHod = (req) => req.user?.role === "hod";

async function ensureInstitutionCalendar(academicYear, userId) {
  const year = String(academicYear || currentAcademicYear()).trim();
  let calendar = await AcademicCalendar.findOne({
    academicYear: year,
    department: null,
  });

  if (!calendar) {
    const { startKey, endKey } = parseAcademicYearRange(year);
    calendar = await AcademicCalendar.create({
      academicYear: year,
      semesterStart: toUtcMidnight(startKey),
      semesterEnd: toUtcMidnight(endKey),
      timezone: TIMEZONE,
      workingWeekdays: DEFAULT_WORKING_WEEKDAYS,
      department: null,
      published: true,
      createdBy: userId,
    });
  } else if (!calendar.published) {
    calendar.published = true;
    await calendar.save();
  }

  return calendar;
}

function buildExceptionPayload({
  dateKey,
  status,
  kind,
  title,
  eventName,
  holidayName,
  reason,
  description,
  category,
}) {
  let normalizedStatus = status ? String(status).trim().toUpperCase() : "";
  if (!["WORKING", "HOLIDAY", "SPECIAL_WORKING"].includes(normalizedStatus)) {
    if (kind === "holiday") normalizedStatus = "HOLIDAY";
    else if (kind === "special-working-day") normalizedStatus = "SPECIAL_WORKING";
    else if (kind === "working-day") normalizedStatus = "WORKING";
  }

  if (!["WORKING", "HOLIDAY", "SPECIAL_WORKING"].includes(normalizedStatus)) {
    return null;
  }

  const normalizedKind = statusToKind(normalizedStatus);
  const cleanEventName = String(eventName || "").trim();
  const cleanHolidayName = String(holidayName || "").trim();
  const cleanReason = String(reason || "").trim();
  const cleanDescription = String(description || "").trim();
  const cleanTitle =
    String(title || "").trim() ||
    (normalizedStatus === "HOLIDAY" ? cleanHolidayName || cleanEventName : cleanEventName || cleanHolidayName) ||
    cleanReason ||
    (normalizedStatus === "HOLIDAY"
      ? "Institutional Holiday"
      : normalizedStatus === "SPECIAL_WORKING"
        ? "Special Working Day"
        : "Working Day");

  const cleanCategory =
    String(category || "").trim() ||
    (normalizedStatus === "HOLIDAY"
      ? "holiday"
      : normalizedStatus === "SPECIAL_WORKING"
        ? "special-working"
        : cleanEventName
          ? "academic-event"
          : "working");

  return {
    date: toUtcMidnight(dateKey),
    dateKey,
    status: normalizedStatus,
    kind: normalizedKind,
    title: cleanTitle,
    eventName: cleanEventName || (normalizedStatus !== "HOLIDAY" ? cleanTitle : ""),
    holidayName: cleanHolidayName || (normalizedStatus === "HOLIDAY" ? cleanTitle : ""),
    reason: cleanReason || cleanTitle,
    description: cleanDescription,
    category: cleanCategory,
  };
}

function formatExceptionDto(doc, dayOrder = null) {
  const dateKey = doc.dateKey || toDateKey(doc.date);
  const status = normalizeEntryStatus(doc);
  return {
    _id: String(doc._id),
    date: dateKey,
    dateKey,
    status,
    kind: doc.kind || statusToKind(status),
    title: doc.title || "",
    eventName: doc.eventName || (status !== "HOLIDAY" ? doc.title : "") || "",
    holidayName: doc.holidayName || (status === "HOLIDAY" ? doc.title : "") || "",
    reason: doc.reason || doc.title || "",
    description: doc.description || "",
    category: doc.category || "",
    published: Boolean(doc.published),
    calendar: doc.calendar ? String(doc.calendar) : null,
    section: doc.section || null,
    dayOrder,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/* =========================================================
   DAY ORDER & AUTHORITATIVE INSTITUTIONAL CALENDAR
========================================================= */

exports.getCurrentDayOrder = async (req, res) => {
  try {
    const requestedDate = req.query.date ? toDateKey(req.query.date) : todayIST();
    if (!requestedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const info = await resolveDayInfo(requestedDate, { academicYear });

    return res.json({
      success: true,
      date: info.date,
      academicYear: info.academicYear,
      dayOrder: info.dayOrder,
      totalDayOrders: info.totalDayOrders,
      status: info.status,
      isWorkingDay: info.isWorkingDay,
      reason: info.reason,
      eventName: info.eventName,
      holidayName: info.holidayName,
      description: info.description,
      category: info.category,
      timezone: info.timezone,
      hasActiveDayOrderSettings: info.hasActiveDayOrderSettings,
      message:
        info.dayOrder === null
          ? info.isWorkingDay
            ? "Day order not available - no active settings or date before starting date"
            : info.reason || "Non-working day"
          : undefined,
    });
  } catch (error) {
    console.error("Get current day order error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not calculate day order",
    });
  }
};

exports.getAcademicCalendarByDate = async (req, res) => {
  try {
    const requestedDate = req.query.date ? toDateKey(req.query.date) : todayIST();
    if (!requestedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const info = await resolveDayInfo(requestedDate, { academicYear });

    return res.json({
      success: true,
      ...info,
    });
  } catch (error) {
    console.error("Get academic calendar by date error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch academic calendar details for date",
    });
  }
};

exports.getMonthCalendar = async (req, res) => {
  try {
    const todayKey = todayIST();
    const [defaultYear, defaultMonth] = todayKey.split("-").map(Number);

    const year = req.query.year ? Number(req.query.year) : defaultYear;
    const month = req.query.month ? Number(req.query.month) : defaultMonth;
    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid year and month (1-12) are required",
      });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const data = await resolveMonthCalendar({
      year,
      month,
      academicYear,
      includeUnpublished: isAdmin(req),
    });

    return res.json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("Get month calendar error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load monthly academic calendar",
    });
  }
};

exports.listUpcomingEvents = async (req, res) => {
  try {
    const fromKey = req.query.from ? toDateKey(req.query.from) : todayIST();
    if (!fromKey) {
      return res.status(400).json({
        success: false,
        message: "Invalid from date. Use YYYY-MM-DD",
      });
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const settings = await resolveActiveSettings(academicYear);
    const effectiveYear = academicYear || settings?.academicYear || currentAcademicYear(fromKey);
    const calendar = await getInstitutionCalendar(effectiveYear, {
      includeUnpublished: isAdmin(req),
    });

    if (!calendar) {
      return res.json({
        success: true,
        academicYear: effectiveYear,
        events: [],
      });
    }

    const rows = await CalendarException.find({
      calendar: calendar._id,
      section: null,
      cancelledAt: null,
      ...(isAdmin(req) ? {} : { published: true }),
      date: { $gte: new Date(toUtcMidnight(fromKey).getTime() - 12 * 3600 * 1000) },
    })
      .sort({ date: 1, createdAt: -1 })
      .limit(limit * 2)
      .lean();

    const filtered = rows
      .filter((row) => {
        const key = row.dateKey || toDateKey(row.date);
        return key && key >= fromKey;
      })
      .slice(0, limit)
      .map((row) => {
        const dto = formatExceptionDto(row);
        return {
          ...dto,
          daysRemaining: diffDays(fromKey, dto.date),
        };
      });

    return res.json({
      success: true,
      academicYear: effectiveYear,
      events: filtered,
    });
  } catch (error) {
    console.error("List upcoming events error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load upcoming academic events",
    });
  }
};

exports.getDayOrderPreview = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const academicYearQuery = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;
    const daysCount = Math.min(Math.max(Number(req.query.days) || 14, 1), 60);

    const savedSettings = await resolveActiveSettings(academicYearQuery);
    const candidateStartKey = req.query.startingDate
      ? toDateKey(req.query.startingDate)
      : savedSettings
        ? toDateKey(savedSettings.startingDateKey || savedSettings.startingDate)
        : null;
    const candidateStartOrder = req.query.startingDayOrder
      ? Number(req.query.startingDayOrder)
      : savedSettings?.startingDayOrder;
    const candidateTotalOrders = req.query.totalDayOrders
      ? Number(req.query.totalDayOrders)
      : savedSettings?.totalDayOrders || 6;

    if (!candidateStartKey || !candidateStartOrder) {
      return res.json({
        success: true,
        preview: [],
        settings: savedSettings || null,
      });
    }

    if (
      !Number.isInteger(candidateStartOrder) ||
      candidateStartOrder < 1 ||
      candidateStartOrder > 6
    ) {
      return res.status(400).json({
        success: false,
        message: "startingDayOrder must be an integer between 1 and 6",
      });
    }

    const effectiveYear =
      academicYearQuery ||
      savedSettings?.academicYear ||
      currentAcademicYear(candidateStartKey);
    const calendar = await getInstitutionCalendar(effectiveYear, {
      includeUnpublished: true,
    });
    const workingWeekdays = calendar?.workingWeekdays || DEFAULT_WORKING_WEEKDAYS;

    const endKey = addDays(candidateStartKey, daysCount - 1);
    const exceptionsMap = calendar
      ? await buildExceptionsMap(calendar._id, candidateStartKey, endKey, {
          includeUnpublished: true,
        })
      : new Map();

    const startStatus = resolveDateStatusPure(candidateStartKey, {
      workingWeekdays,
      exceptionsMap,
    });

    if (!startStatus.isWorkingDay) {
      return res.status(400).json({
        success: false,
        message: `Starting date (${candidateStartKey}) is not a working day (${startStatus.reason})`,
      });
    }

    const candidateSettings = {
      academicYear: effectiveYear,
      startingDate: toUtcMidnight(candidateStartKey),
      startingDateKey: candidateStartKey,
      startingDayOrder: candidateStartOrder,
      totalDayOrders: candidateTotalOrders,
      isActive: true,
    };

    const preview = buildDayOrderRangePure(candidateStartKey, endKey, {
      settings: candidateSettings,
      workingWeekdays,
      exceptionsMap,
    });

    return res.json({
      success: true,
      academicYear: effectiveYear,
      preview,
      settings: savedSettings
        ? {
            ...savedSettings,
            startingDate: toDateKey(savedSettings.startingDateKey || savedSettings.startingDate),
          }
        : null,
    });
  } catch (error) {
    console.error("Day order preview error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not generate day order preview",
    });
  }
};

exports.saveDayOrderSettings = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const {
      academicYear,
      startingDate,
      startingDayOrder,
      totalDayOrders = 6,
      isActive = true,
      deactivateOthers = false,
    } = req.body;

    const cleanYear = String(academicYear || "").trim();
    const startKey = toDateKey(startingDate);
    const parsedStartOrder = Number(startingDayOrder);
    const parsedTotalOrders = Number(totalDayOrders);

    if (!cleanYear) {
      return res.status(400).json({
        success: false,
        message: "Academic year is required",
      });
    }

    if (!startKey || !isValidDateKey(startKey)) {
      return res.status(400).json({
        success: false,
        message: "Valid starting date (YYYY-MM-DD) is required",
      });
    }

    if (!Number.isInteger(parsedStartOrder) || parsedStartOrder < 1 || parsedStartOrder > 6) {
      return res.status(400).json({
        success: false,
        message: "Starting day order must be an integer between 1 and 6",
      });
    }

    if (!Number.isInteger(parsedTotalOrders) || parsedTotalOrders < 1 || parsedTotalOrders > 6) {
      return res.status(400).json({
        success: false,
        message: "Total day orders must be an integer between 1 and 6",
      });
    }

    const calendar = await getInstitutionCalendar(cleanYear, { includeUnpublished: true });
    const workingWeekdays = calendar?.workingWeekdays || DEFAULT_WORKING_WEEKDAYS;
    const exceptionsMap = calendar
      ? await buildExceptionsMap(calendar._id, startKey, startKey, { includeUnpublished: true })
      : new Map();

    const startStatus = resolveDateStatusPure(startKey, {
      workingWeekdays,
      exceptionsMap,
    });

    if (!startStatus.isWorkingDay) {
      return res.status(400).json({
        success: false,
        message: `Starting date (${startKey}) must be a valid working date. Currently marked as: ${startStatus.reason}`,
      });
    }

    const activeFlag = Boolean(isActive);
    if (activeFlag && deactivateOthers) {
      await DayOrderSettings.updateMany(
        { academicYear: { $ne: cleanYear }, isActive: true },
        { $set: { isActive: false, updatedBy: idOf(req) } }
      );
    }

    const existing = await DayOrderSettings.findOne({ academicYear: cleanYear });
    if (existing) {
      existing.startingDate = toUtcMidnight(startKey);
      existing.startingDateKey = startKey;
      existing.startingDayOrder = parsedStartOrder;
      existing.totalDayOrders = parsedTotalOrders;
      existing.isActive = activeFlag;
      existing.updatedBy = idOf(req);
      await existing.save();
    } else {
      await DayOrderSettings.create({
        academicYear: cleanYear,
        startingDate: toUtcMidnight(startKey),
        startingDateKey: startKey,
        startingDayOrder: parsedStartOrder,
        totalDayOrders: parsedTotalOrders,
        isActive: activeFlag,
        createdBy: idOf(req),
        updatedBy: idOf(req),
      });
    }

    const settings = await DayOrderSettings.findOne({ academicYear: cleanYear }).lean();

    return res.json({
      success: true,
      settings: {
        ...settings,
        startingDate: toDateKey(settings.startingDateKey || settings.startingDate),
      },
      message: "Day order settings saved successfully",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Conflicting day order configuration for this academic year",
      });
    }
    console.error("Save day order settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save day order settings",
    });
  }
};

exports.getDayOrderSettings = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const allRows = await DayOrderSettings.find().sort({ isActive: -1, updatedAt: -1 }).lean();
    const allSettings = allRows.map((item) => ({
      ...item,
      startingDate: toDateKey(item.startingDateKey || item.startingDate),
    }));

    let settings = null;
    if (academicYear) {
      settings = allSettings.find((s) => s.academicYear === academicYear) || null;
    } else {
      settings = allSettings.find((s) => s.isActive) || allSettings[0] || null;
    }

    return res.json({
      success: true,
      settings,
      allSettings,
    });
  } catch (error) {
    console.error("Get day order settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not fetch day order settings",
    });
  }
};

/* =========================================================
   ADMIN DASHBOARD STATS & CALENDAR ENTRY CRUD
========================================================= */

exports.getAdminDashboardStats = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const todayKey = todayIST();
    const requestedYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const activeSettings = await resolveActiveSettings(requestedYear);
    const effectiveYear =
      requestedYear || activeSettings?.academicYear || currentAcademicYear(todayKey);

    const [todayInfo, calendar, classesCount, coursesCount, subjectsCount, publishedTimetablesCount] =
      await Promise.all([
        resolveDayInfo(todayKey, { academicYear: effectiveYear, includeUnpublished: true }),
        getInstitutionCalendar(effectiveYear, { includeUnpublished: true }),
        Class.countDocuments({ isActive: true }),
        Course.countDocuments({ isActive: true }),
        Subject.countDocuments({ isActive: true }),
        Timetable.countDocuments({ status: "published" }),
      ]);

    const workingWeekdays = calendar?.workingWeekdays || DEFAULT_WORKING_WEEKDAYS;
    const range = calendar
      ? {
          startKey: toDateKey(calendar.semesterStart),
          endKey: toDateKey(calendar.semesterEnd),
        }
      : parseAcademicYearRange(effectiveYear);

    const exceptionsMap = calendar
      ? await buildExceptionsMap(calendar._id, range.startKey, range.endKey, {
          includeUnpublished: true,
        })
      : new Map();

    let totalWorkingDays = 0;
    let totalHolidays = 0;
    let explicitHolidaysCount = 0;
    let specialWorkingDaysCount = 0;

    let cursor = range.startKey;
    while (cursor && cursor <= range.endKey) {
      const st = resolveDateStatusPure(cursor, { workingWeekdays, exceptionsMap });
      if (st.isWorkingDay) {
        totalWorkingDays += 1;
        if (st.status === "SPECIAL_WORKING") specialWorkingDaysCount += 1;
      } else {
        totalHolidays += 1;
        if (st.isOverride) explicitHolidaysCount += 1;
      }
      cursor = addDays(cursor, 1);
    }

    const upcomingRows = calendar
      ? await CalendarException.find({
          calendar: calendar._id,
          section: null,
          cancelledAt: null,
          date: { $gte: new Date(toUtcMidnight(todayKey).getTime() - 12 * 3600 * 1000) },
        })
          .sort({ date: 1 })
          .limit(30)
          .lean()
      : [];

    const upcomingEvents = upcomingRows
      .filter((row) => (row.dateKey || toDateKey(row.date)) >= todayKey)
      .slice(0, 10)
      .map((row) => {
        const dto = formatExceptionDto(row);
        return {
          ...dto,
          daysRemaining: diffDays(todayKey, dto.date),
        };
      });

    return res.json({
      success: true,
      academicYear: effectiveYear,
      today: todayKey,
      currentDayOrder: todayInfo.dayOrder,
      todayStatus: todayInfo.status,
      isWorkingDay: todayInfo.isWorkingDay,
      todayReason: todayInfo.reason,
      todayEventName: todayInfo.eventName,
      todayHolidayName: todayInfo.holidayName,
      totalWorkingDays,
      totalHolidays,
      explicitHolidaysCount,
      specialWorkingDaysCount,
      upcomingEventsCount: upcomingEvents.length,
      upcomingEvents,
      dayOrderSettings: activeSettings
        ? {
            ...activeSettings,
            startingDate: toDateKey(activeSettings.startingDateKey || activeSettings.startingDate),
          }
        : null,
      calendar: calendar
        ? {
            _id: String(calendar._id),
            academicYear: calendar.academicYear,
            semesterStart: toDateKey(calendar.semesterStart),
            semesterEnd: toDateKey(calendar.semesterEnd),
            workingWeekdays: calendar.workingWeekdays,
            published: calendar.published,
          }
        : null,
      counts: {
        classes: classesCount,
        courses: coursesCount,
        subjects: subjectsCount,
        publishedTimetables: publishedTimetablesCount,
      },
    });
  } catch (error) {
    console.error("Get admin dashboard stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load admin dashboard statistics",
    });
  }
};

exports.createCalendarEntry = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const {
      date,
      status,
      kind,
      academicYear,
      title,
      eventName,
      holidayName,
      reason,
      description,
      category,
    } = req.body;

    const dateKey = toDateKey(date);
    if (!dateKey || !isValidDateKey(dateKey)) {
      return res.status(400).json({
        success: false,
        message: "Valid date (YYYY-MM-DD) is required",
      });
    }

    const payload = buildExceptionPayload({
      dateKey,
      status,
      kind,
      title,
      eventName,
      holidayName,
      reason,
      description,
      category,
    });

    if (!payload) {
      return res.status(400).json({
        success: false,
        message: "Status must be WORKING, HOLIDAY, or SPECIAL_WORKING",
      });
    }

    const effectiveYear = String(academicYear || currentAcademicYear(dateKey)).trim();
    const calendar = await ensureInstitutionCalendar(effectiveYear, idOf(req));

    const existing = await CalendarException.findOne({
      calendar: calendar._id,
      section: null,
      cancelledAt: null,
      $or: [{ dateKey }, { date: toUtcMidnight(dateKey) }],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A calendar entry already exists for this date. Edit the existing entry instead.",
      });
    }

    const entry = await CalendarException.create({
      ...payload,
      calendar: calendar._id,
      section: null,
      published: true,
      createdBy: idOf(req),
      updatedBy: idOf(req),
    });

    if (payload.status === "HOLIDAY" || payload.status === "SPECIAL_WORKING") {
      await Notification.updateOne(
        { targetKey: `institution-calendar:${entry._id}` },
        {
          $setOnInsert: {
            kind: payload.kind,
            title: payload.title,
            message: payload.description || payload.reason,
            class: null,
            section: null,
            targetKey: `institution-calendar:${entry._id}`,
            link: "/student/timetable",
            createdBy: idOf(req),
          },
        },
        { upsert: true }
      ).catch(() => {});
    }

    const dayInfo = await resolveDayInfo(dateKey, { academicYear: effectiveYear });

    return res.status(201).json({
      success: true,
      entry: formatExceptionDto(entry, dayInfo.dayOrder),
      dayInfo,
      message: "Calendar entry saved successfully",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A calendar entry already exists for this date",
      });
    }
    console.error("Create calendar entry error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create calendar entry",
    });
  }
};

exports.updateCalendarEntry = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    if (!ensureValidObjectId(req.params.id, res, "calendar entry ID")) return;

    const entry = await CalendarException.findOne({
      _id: req.params.id,
      cancelledAt: null,
    }).populate("calendar", "department academicYear");

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Calendar entry not found",
      });
    }

    const targetDateKey = req.body.date
      ? toDateKey(req.body.date)
      : entry.dateKey || toDateKey(entry.date);

    if (!targetDateKey || !isValidDateKey(targetDateKey)) {
      return res.status(400).json({
        success: false,
        message: "Valid date (YYYY-MM-DD) is required",
      });
    }

    const payload = buildExceptionPayload({
      dateKey: targetDateKey,
      status: req.body.status ?? entry.status,
      kind: req.body.kind ?? entry.kind,
      title: req.body.title ?? entry.title,
      eventName: req.body.eventName ?? entry.eventName,
      holidayName: req.body.holidayName ?? entry.holidayName,
      reason: req.body.reason ?? entry.reason,
      description: req.body.description ?? entry.description,
      category: req.body.category ?? entry.category,
    });

    if (!payload) {
      return res.status(400).json({
        success: false,
        message: "Status must be WORKING, HOLIDAY, or SPECIAL_WORKING",
      });
    }

    if (targetDateKey !== (entry.dateKey || toDateKey(entry.date))) {
      const duplicate = await CalendarException.findOne({
        _id: { $ne: entry._id },
        calendar: entry.calendar?._id || entry.calendar,
        section: entry.section || null,
        cancelledAt: null,
        $or: [{ dateKey: targetDateKey }, { date: toUtcMidnight(targetDateKey) }],
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Another calendar entry already exists for the selected date",
        });
      }
    }

    Object.assign(entry, payload, {
      published: true,
      updatedBy: idOf(req),
    });
    await entry.save();

    const effectiveYear = entry.calendar?.academicYear || req.body.academicYear;
    const dayInfo = await resolveDayInfo(targetDateKey, { academicYear: effectiveYear });

    return res.json({
      success: true,
      entry: formatExceptionDto(entry, dayInfo.dayOrder),
      dayInfo,
      message: "Calendar entry updated successfully",
    });
  } catch (error) {
    console.error("Update calendar entry error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update calendar entry",
    });
  }
};

exports.deleteCalendarEntry = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    if (!ensureValidObjectId(req.params.id, res, "calendar entry ID")) return;

    const entry = await CalendarException.findOne({
      _id: req.params.id,
      cancelledAt: null,
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Calendar entry not found",
      });
    }

    entry.cancelledAt = new Date();
    entry.updatedBy = idOf(req);
    await entry.save();

    return res.json({
      success: true,
      message: "Calendar entry deleted successfully",
    });
  } catch (error) {
    console.error("Delete calendar entry error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not delete calendar entry",
    });
  }
};

exports.saveWorkingWeekdays = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: "Administrator access required",
      });
    }

    const { academicYear, workingWeekdays, semesterStart, semesterEnd } = req.body;
    const cleanYear = String(academicYear || currentAcademicYear()).trim();

    if (
      !Array.isArray(workingWeekdays) ||
      workingWeekdays.length === 0 ||
      workingWeekdays.some((d) => !Number.isInteger(Number(d)) || Number(d) < 0 || Number(d) > 6)
    ) {
      return res.status(400).json({
        success: false,
        message: "workingWeekdays must be a non-empty array of integers from 0 to 6",
      });
    }

    const normalizedWeekdays = Array.from(new Set(workingWeekdays.map(Number))).sort((a, b) => a - b);
    const defaultRange = parseAcademicYearRange(cleanYear);
    const startKey = semesterStart ? toDateKey(semesterStart) : defaultRange.startKey;
    const endKey = semesterEnd ? toDateKey(semesterEnd) : defaultRange.endKey;

    if (!startKey || !endKey || endKey <= startKey) {
      return res.status(400).json({
        success: false,
        message: "Valid semesterStart and semesterEnd dates are required",
      });
    }

    let calendar = await AcademicCalendar.findOne({
      academicYear: cleanYear,
      department: null,
    });

    if (!calendar) {
      calendar = await AcademicCalendar.create({
        academicYear: cleanYear,
        semesterStart: toUtcMidnight(startKey),
        semesterEnd: toUtcMidnight(endKey),
        timezone: TIMEZONE,
        workingWeekdays: normalizedWeekdays,
        department: null,
        published: true,
        createdBy: idOf(req),
      });
    } else {
      calendar.workingWeekdays = normalizedWeekdays;
      if (semesterStart) calendar.semesterStart = toUtcMidnight(startKey);
      if (semesterEnd) calendar.semesterEnd = toUtcMidnight(endKey);
      calendar.timezone = TIMEZONE;
      calendar.published = true;
      await calendar.save();
    }

    return res.json({
      success: true,
      calendar,
      message: "Institution working weekdays updated without overriding explicit date entries",
    });
  } catch (error) {
    console.error("Save working weekdays error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save working weekdays configuration",
    });
  }
};

/* =========================================================
   EXISTING CALENDAR & EXCEPTION ROUTES (WITH FIXED AUTHZ)
========================================================= */

exports.createCalendar = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only HOD or admin can create calendars",
      });
    }

    const {
      academicYear,
      semesterStart,
      semesterEnd,
      workingWeekdays = DEFAULT_WORKING_WEEKDAYS,
    } = req.body;

    const startKey = toDateKey(semesterStart);
    const endKey = toDateKey(semesterEnd);
    if (
      !academicYear ||
      !startKey ||
      !endKey ||
      startKey >= endKey ||
      !Array.isArray(workingWeekdays) ||
      workingWeekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid year, date range and weekdays (0–6) are required",
      });
    }

    let department = req.body.department || null;
    if (isHod(req)) {
      const departments = await departmentAccess.departmentsFor(req.user);
      if (!department && departments.length === 1) department = departments[0];
      if (!department) {
        return res.status(403).json({
          success: false,
          message: "Only an administrator can create an institution-wide calendar",
        });
      }
      if (!departments.some((id) => String(id) === String(department))) {
        return res.status(403).json({
          success: false,
          message: "Select a department assigned to your HOD account",
        });
      }
    }

    const calendar = await AcademicCalendar.create({
      academicYear: String(academicYear).trim(),
      semesterStart: toUtcMidnight(startKey),
      semesterEnd: toUtcMidnight(endKey),
      workingWeekdays,
      timezone: TIMEZONE,
      createdBy: idOf(req),
      department,
    });

    return res.status(201).json({ success: true, calendar });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000 ? "Calendar already exists for this year" : "Could not create calendar",
    });
  }
};

exports.listCalendars = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: idOf(req) })
        .populate("class", "course")
        .lean();
      filter = {
        published: true,
        $or: profile?.class?.course
          ? [{ department: profile.class.course }, { department: null }]
          : [{ department: null }],
      };
    } else if (isHod(req)) {
      const depts = await departmentAccess.departmentsFor(req.user);
      filter = {
        $or: [{ department: { $in: depts } }, { department: null, published: true }],
      };
    } else if (req.user.role === "staff") {
      const subjects = await SubjectAssignment.find({
        staff: idOf(req),
        isActive: true,
      }).distinct("subject");
      const classIds = await Subject.find({ _id: { $in: subjects } }).distinct("class");
      const departments = await Class.find({ _id: { $in: classIds } }).distinct("course");
      filter = {
        published: true,
        $or: [{ department: { $in: departments } }, { department: null }],
      };
    }

    if (req.query.departmentId && req.user.role !== "student") {
      if (isHod(req) && !(await departmentAccess.hasDepartment(req.user, req.query.departmentId))) {
        return res.status(403).json({
          success: false,
          message: "Department is outside your HOD assignment",
        });
      }
      filter = { ...filter, department: req.query.departmentId };
      delete filter.$or;
    }

    const calendars = await AcademicCalendar.find(filter).sort({ semesterStart: -1 }).lean();
    return res.json({ success: true, calendars });
  } catch (error) {
    console.error("List calendars error:", error);
    return res.status(500).json({ success: false, message: "Could not load calendars" });
  }
};

exports.publishCalendar = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only HOD or admin can publish calendars",
      });
    }
    if (!ensureValidObjectId(req.params.id, res, "calendar ID")) return;

    const calendar = await AcademicCalendar.findById(req.params.id);
    if (!calendar) {
      return res.status(404).json({ success: false, message: "Calendar not found" });
    }
    if (isHod(req)) {
      if (!calendar.department) {
        return res.status(403).json({
          success: false,
          message: "Only an administrator can publish an institution-wide calendar",
        });
      }
      if (!(await departmentAccess.hasDepartment(req.user, calendar.department))) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your HOD assignment",
        });
      }
    }

    calendar.published = true;
    await calendar.save();
    return res.json({ success: true, calendar });
  } catch (error) {
    console.error("Publish calendar error:", error);
    return res.status(500).json({ success: false, message: "Could not publish calendar" });
  }
};

exports.addException = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only administrators or authorized HODs can manage calendar entries",
      });
    }

    const {
      date,
      title,
      calendarId,
      kind,
      status,
      section,
      description = "",
      eventName = "",
      holidayName = "",
      reason = "",
      category = "",
    } = req.body;

    const dateKey = toDateKey(date);
    if (!dateKey || !calendarId) {
      return res.status(400).json({
        success: false,
        message: "Valid date (YYYY-MM-DD) and calendarId are required",
      });
    }
    if (!ensureValidObjectId(calendarId, res, "calendar ID")) return;

    const payload = buildExceptionPayload({
      dateKey,
      status,
      kind,
      title,
      eventName,
      holidayName,
      reason,
      description,
      category,
    });
    if (!payload) {
      return res.status(400).json({
        success: false,
        message: "Valid exception kind or status is required",
      });
    }

    const calendar = await AcademicCalendar.findById(calendarId);
    if (!calendar) {
      return res.status(404).json({ success: false, message: "Calendar not found" });
    }

    if (isHod(req)) {
      if (!calendar.department) {
        return res.status(403).json({
          success: false,
          message: "Only an administrator can modify the institution-wide academic calendar",
        });
      }
      if (!(await departmentAccess.hasDepartment(req.user, calendar.department))) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your HOD assignment",
        });
      }
    }

    const startKey = toDateKey(calendar.semesterStart);
    const endKey = toDateKey(calendar.semesterEnd);
    if ((startKey && dateKey < startKey) || (endKey && dateKey > endKey)) {
      return res.status(400).json({
        success: false,
        message: "Exception date must be within the calendar range",
      });
    }

    const normalizedSection = section ? String(section).trim().toUpperCase() : null;
    if (
      normalizedSection &&
      calendar.department &&
      !(await Class.exists({ course: calendar.department, section: normalizedSection }))
    ) {
      return res.status(400).json({
        success: false,
        message: "Section does not exist in this department",
      });
    }

    const existing = await CalendarException.findOne({
      calendar: calendarId,
      section: normalizedSection,
      cancelledAt: null,
      $or: [{ dateKey }, { date: toUtcMidnight(dateKey) }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An exception already exists for this date and section",
      });
    }

    const exception = await CalendarException.create({
      ...payload,
      calendar: calendarId,
      section: normalizedSection,
      published: isAdmin(req),
      createdBy: idOf(req),
      updatedBy: idOf(req),
    });

    return res.status(201).json({ success: true, exception });
  } catch (error) {
    console.error("Add exception error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save calendar exception",
    });
  }
};

exports.listExceptions = async (req, res) => {
  try {
    const query = { cancelledAt: null };
    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: idOf(req) })
        .populate("class", "course")
        .lean();
      query.published = true;
      const section = String(profile?.section || "").trim().toUpperCase();
      query.$or = section ? [{ section: null }, { section }] : [{ section: null }];
      const calFilter = profile?.class?.course
        ? { $or: [{ department: profile.class.course }, { department: null }] }
        : { department: null };
      const calendars = await AcademicCalendar.find(calFilter).distinct("_id");
      if (
        req.query.calendarId &&
        !calendars.some((id) => String(id) === String(req.query.calendarId))
      ) {
        return res.status(403).json({
          success: false,
          message: "Calendar is not available to your class",
        });
      }
      query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
    } else if (isHod(req)) {
      const depts = await departmentAccess.departmentsFor(req.user);
      const calendars = await AcademicCalendar.find({
        $or: [{ department: { $in: depts } }, { department: null, published: true }],
      }).distinct("_id");
      if (
        req.query.calendarId &&
        !calendars.some((id) => String(id) === String(req.query.calendarId))
      ) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your HOD assignment",
        });
      }
      query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
    } else if (req.user.role === "staff") {
      query.published = true;
      const subjects = await SubjectAssignment.find({
        staff: idOf(req),
        isActive: true,
      }).distinct("subject");
      const classIds = await Subject.find({ _id: { $in: subjects } }).distinct("class");
      const departments = await Class.find({ _id: { $in: classIds } }).distinct("course");
      const calendars = await AcademicCalendar.find({
        $or: [{ department: { $in: departments } }, { department: null, published: true }],
      }).distinct("_id");
      if (
        req.query.calendarId &&
        !calendars.some((id) => String(id) === String(req.query.calendarId))
      ) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your subject assignments",
        });
      }
      query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
    } else if (req.query.calendarId) {
      query.calendar = req.query.calendarId;
    }

    if (req.query.from || req.query.to) {
      const fromKey = req.query.from ? toDateKey(req.query.from) : null;
      const toKey = req.query.to ? toDateKey(req.query.to) : null;
      query.date = {
        ...(fromKey ? { $gte: new Date(toUtcMidnight(fromKey).getTime() - 12 * 3600 * 1000) } : {}),
        ...(toKey ? { $lte: new Date(toUtcMidnight(toKey).getTime() + 24 * 3600 * 1000) } : {}),
      };
    }

    const exceptions = await CalendarException.find(query).sort({ date: 1 }).lean();
    return res.json({ success: true, exceptions });
  } catch (error) {
    console.error("List exceptions error:", error);
    return res.status(500).json({ success: false, message: "Could not load exceptions" });
  }
};

exports.publishException = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only HOD or admin can publish calendar changes",
      });
    }
    if (!ensureValidObjectId(req.params.id, res, "exception ID")) return;

    const exception = await CalendarException.findById(req.params.id).populate(
      "calendar",
      "department"
    );
    if (!exception) {
      return res.status(404).json({ success: false, message: "Calendar exception not found" });
    }
    if (exception.cancelledAt) {
      return res.status(409).json({
        success: false,
        message: "Cancelled calendar exceptions cannot be published",
      });
    }
    if (isHod(req)) {
      if (!exception.calendar?.department) {
        return res.status(403).json({
          success: false,
          message: "Only an administrator can publish institution-wide calendar changes",
        });
      }
      if (!(await departmentAccess.hasDepartment(req.user, exception.calendar.department))) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your HOD assignment",
        });
      }
    }

    exception.published = true;
    await exception.save();

    if (exception.calendar?.department) {
      const classIds = await Class.find({ course: exception.calendar.department }).distinct("_id");
      const targets = await Class.find({
        _id: { $in: classIds },
        ...(exception.section ? { section: exception.section } : {}),
      })
        .select("_id section")
        .lean();

      await Notification.bulkWrite(
        targets.map((klass) => ({
          updateOne: {
            filter: { targetKey: `calendar:${exception._id}:${klass._id}` },
            update: {
              $setOnInsert: {
                kind: exception.kind,
                title: exception.title,
                message: exception.description,
                class: klass._id,
                section: exception.section || null,
                targetKey: `calendar:${exception._id}:${klass._id}`,
                link: "/student/timetable",
                createdBy: idOf(req),
              },
            },
            upsert: true,
          },
        }))
      ).catch(() => {});
    }

    return res.json({ success: true, exception });
  } catch (error) {
    console.error("Publish exception error:", error);
    return res.status(500).json({ success: false, message: "Could not publish exception" });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only HOD or admin can publish announcements",
      });
    }

    const { departmentId, title, message = "", section = null } = req.body;
    if (!title || String(title).trim().length > 200 || String(message).length > 1000) {
      return res.status(400).json({
        success: false,
        message: "A title (up to 200 characters) is required",
      });
    }

    if (isHod(req)) {
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: "departmentId is required",
        });
      }
      if (!(await departmentAccess.hasDepartment(req.user, departmentId))) {
        return res.status(403).json({
          success: false,
          message: "Department is outside your HOD assignment",
        });
      }
    }

    const announcementId = crypto.randomUUID();
    if (!departmentId && isAdmin(req)) {
      await Notification.create({
        kind: "announcement",
        title: String(title).trim(),
        message: String(message).trim(),
        class: null,
        section: null,
        targetKey: `announcement:${announcementId}:all`,
        link: "/student/notifications",
        createdBy: idOf(req),
      });
      return res.status(201).json({ success: true, announcementId, recipients: "all" });
    }

    const classes = await Class.find({
      course: departmentId,
      ...(section ? { section: String(section).toUpperCase() } : {}),
    })
      .select("_id section")
      .lean();
    if (!classes.length) {
      return res.status(404).json({
        success: false,
        message: "No classes are available for this announcement",
      });
    }

    await Notification.bulkWrite(
      classes.map((klass) => {
        const targetKey = `announcement:${announcementId}:${klass._id}`;
        return {
          updateOne: {
            filter: { targetKey },
            update: {
              $setOnInsert: {
                kind: "announcement",
                title: String(title).trim(),
                message: String(message).trim(),
                class: klass._id,
                section: section ? String(section).toUpperCase() : null,
                targetKey,
                link: "/student/notifications",
                createdBy: idOf(req),
              },
            },
            upsert: true,
          },
        };
      })
    );

    return res.status(201).json({ success: true, announcementId, recipients: classes.length });
  } catch (error) {
    console.error("Create announcement error:", error);
    return res.status(500).json({ success: false, message: "Could not publish announcement" });
  }
};

exports.listAnnouncements = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }
    const query = { kind: "announcement" };
    if (isHod(req)) {
      const depts = await departmentAccess.departmentsFor(req.user);
      const classIds = await Class.find({ course: { $in: depts } }).distinct("_id");
      query.$or = [{ class: { $in: classIds } }, { class: null }];
    }
    const announcements = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.json({ success: true, announcements });
  } catch (error) {
    console.error("List announcements error:", error);
    return res.status(500).json({ success: false, message: "Could not load announcements" });
  }
};

exports.departmentActivity = async (req, res) => {
  if (!["hod", "admin"].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Only HOD or admin can view department activity",
    });
  }
  const departmentId = req.query.departmentId;
  if (!departmentId) {
    return res.status(400).json({ success: false, message: "departmentId is required" });
  }
  if (isHod(req) && !(await departmentAccess.hasDepartment(req.user, departmentId))) {
    return res.status(403).json({
      success: false,
      message: "Department is outside your HOD assignment",
    });
  }
  const classes = await Class.find({ course: departmentId }).distinct("_id");
  const activity = await Notification.find({ class: { $in: classes } })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.json({ success: true, activity });
};

exports.cancelException = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Calendar management permission required",
      });
    }
    if (!ensureValidObjectId(req.params.id, res, "exception ID")) return;

    const exception = await CalendarException.findById(req.params.id).populate(
      "calendar",
      "department"
    );
    if (!exception) {
      return res.status(404).json({ success: false, message: "Calendar exception not found" });
    }
    if (isHod(req)) {
      if (!exception.calendar?.department) {
        return res.status(403).json({
          success: false,
          message: "Only an administrator can cancel institution-wide calendar entries",
        });
      }
      if (!(await departmentAccess.hasDepartment(req.user, exception.calendar.department))) {
        return res.status(403).json({
          success: false,
          message: "Calendar is outside your HOD assignment",
        });
      }
    }

    exception.cancelledAt = new Date();
    exception.updatedBy = idOf(req);
    await exception.save();
    return res.json({ success: true, exception });
  } catch (error) {
    console.error("Cancel exception error:", error);
    return res.status(500).json({ success: false, message: "Could not cancel calendar exception" });
  }
};

exports.dayStatus = async (req, res) => {
  try {
    const dateKey = req.query.date ? toDateKey(req.query.date) : todayIST();
    if (!dateKey) {
      return res.status(400).json({ success: false, message: "Invalid date format" });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const info = await resolveDayInfo(dateKey, { academicYear });

    return res.json({
      success: true,
      date: info.date,
      academicYear: info.academicYear,
      status: info.status,
      isWorkingDay: info.isWorkingDay,
      dayOrder: info.dayOrder,
      reason: info.reason,
      eventName: info.eventName,
      holidayName: info.holidayName,
      description: info.description,
      calendarId: info.calendarId,
    });
  } catch (_error) {
    return res.status(500).json({
      success: false,
      message: "Could not calculate working-day status",
    });
  }
};

/* =========================================================
   TIMETABLE MANAGEMENT & ROLE-SCOPED FETCHING
========================================================= */

const slotOf = (entry) => entry.dayOrder ?? entry.weekday;

const validateEntries = (entries) => {
  const problems = [];
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    if (a.startTime >= a.endTime) {
      problems.push(`Period ${a.period}: end time must follow start time`);
    }
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (slotOf(a) === slotOf(b)) {
        if (Number(a.period) === Number(b.period)) {
          problems.push(`Duplicate period ${a.period} on slot ${slotOf(a)}`);
        }
        if (a.startTime < b.endTime && b.startTime < a.endTime) {
          problems.push(
            `Overlapping periods ${a.period} and ${b.period} on slot ${slotOf(a)}`
          );
        }
      }
    }
  }
  return problems;
};

exports.saveTimetable = async (req, res) => {
  try {
    if (!["staff", "hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Timetable management permission required",
      });
    }

    const { classId, academicYear, semester, entries = [] } = req.body;
    if (!classId || !academicYear || !semester || !Array.isArray(entries)) {
      return res.status(400).json({
        success: false,
        message: "Class, academic year, semester and entries are required",
      });
    }

    if (isHod(req) && !(await departmentAccess.classIsInDepartment(req.user, classId))) {
      return res.status(403).json({
        success: false,
        message: "Class is outside your assigned department",
      });
    }

    if (req.user.role === "staff") {
      const assignedSubjects = await SubjectAssignment.find({
        staff: idOf(req),
        isActive: true,
      }).distinct("subject");
      const assignedClasses = await Subject.find({
        _id: { $in: assignedSubjects },
      }).distinct("class");
      if (!assignedClasses.some((id) => String(id) === String(classId))) {
        return res.status(403).json({
          success: false,
          message: "Class is outside your subject assignments",
        });
      }
    }

    const normalizedEntries = entries.map((entry) => {
      const dayOrder =
        entry.dayOrder !== undefined && entry.dayOrder !== null
          ? Number(entry.dayOrder)
          : entry.weekday >= 1 && entry.weekday <= 6
            ? Number(entry.weekday)
            : null;
      const weekday =
        entry.weekday !== undefined && entry.weekday !== null
          ? Number(entry.weekday)
          : dayOrder ?? 1;
      return {
        ...entry,
        weekday,
        dayOrder,
        period: Number(entry.period),
      };
    });

    const conflicts = validateEntries(normalizedEntries);
    for (const entry of normalizedEntries) {
      const subject = await Subject.findById(entry.subject).select("class").lean();
      if (!subject || String(subject.class) !== String(classId)) {
        conflicts.push(`Subject ${entry.subject} does not belong to this class`);
      }
      const assigned = await SubjectAssignment.exists({
        subject: entry.subject,
        staff: entry.staff,
        isActive: true,
      });
      if (!assigned) {
        conflicts.push(`Staff member ${entry.staff} is not assigned to subject ${entry.subject}`);
      }
      const sameTeacher = await Timetable.findOne({
        status: "published",
        "entries.staff": entry.staff,
        class: { $ne: classId },
      }).lean();
      if (
        sameTeacher?.entries?.some(
          (e) =>
            String(e.staff) === String(entry.staff) &&
            slotOf(e) === slotOf(entry) &&
            e.startTime < entry.endTime &&
            entry.startTime < e.endTime
        )
      ) {
        conflicts.push(`Staff member ${entry.staff} has an overlapping published class`);
      }
    }

    if (conflicts.length) {
      return res.status(409).json({ success: false, conflicts });
    }

    let timetable = await Timetable.findOne({ class: classId });
    if (!timetable) {
      timetable = new Timetable({
        class: classId,
        academicYear,
        semester,
        updatedBy: idOf(req),
      });
    }
    timetable.academicYear = academicYear;
    timetable.semester = semester;
    timetable.draftEntries = normalizedEntries;
    timetable.hasDraft = true;
    timetable.updatedBy = idOf(req);
    await timetable.save();

    return res.json({ success: true, timetable });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Could not save timetable",
    });
  }
};

exports.publishTimetable = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only HOD or admin can publish timetables",
      });
    }
    if (!ensureValidObjectId(req.params.id, res, "timetable ID")) return;

    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) {
      return res.status(404).json({ success: false, message: "Timetable not found" });
    }
    if (isHod(req) && !(await departmentAccess.classIsInDepartment(req.user, timetable.class))) {
      return res.status(403).json({
        success: false,
        message: "Timetable is outside your assigned department",
      });
    }

    const entriesToPublish = timetable.hasDraft ? timetable.draftEntries : timetable.entries;
    if (!entriesToPublish.length) {
      return res.status(400).json({
        success: false,
        message: "Cannot publish an empty timetable",
      });
    }

    const conflicts = validateEntries(entriesToPublish);
    for (const entry of entriesToPublish) {
      const clashes = await Timetable.find({
        _id: { $ne: timetable._id },
        status: "published",
        "entries.staff": entry.staff,
      })
        .select("entries")
        .lean();
      if (
        clashes.some((row) =>
          row.entries.some(
            (other) =>
              String(other.staff) === String(entry.staff) &&
              slotOf(other) === slotOf(entry) &&
              other.startTime < entry.endTime &&
              entry.startTime < other.endTime
          )
        )
      ) {
        conflicts.push(`Staff member ${entry.staff} has an overlapping published class`);
      }
    }

    if (conflicts.length) {
      return res.status(409).json({ success: false, conflicts });
    }

    timetable.entries = entriesToPublish;
    timetable.draftEntries = [];
    timetable.hasDraft = false;
    timetable.status = "published";
    const revision = timetable.publicationHistory.length + 1;
    timetable.publicationHistory.push({
      publishedBy: idOf(req),
      publishedAt: new Date(),
      revision,
      academicYear: timetable.academicYear,
      semester: timetable.semester,
      entries: entriesToPublish,
    });
    await timetable.save();

    const classData = await Class.findById(timetable.class).select("section").lean();
    await Notification.updateOne(
      { targetKey: `timetable:${timetable._id}:r${revision}` },
      {
        $setOnInsert: {
          kind: "timetable",
          title: "Timetable updated",
          message: `Revision ${revision} is published.`,
          class: timetable.class,
          section: classData?.section || null,
          targetKey: `timetable:${timetable._id}:r${revision}`,
          link: "/student/timetable",
          createdBy: idOf(req),
        },
      },
      { upsert: true }
    ).catch(() => {});

    return res.json({ success: true, timetable });
  } catch (_error) {
    return res.status(500).json({
      success: false,
      message: "Could not publish timetable",
    });
  }
};

exports.getTimetable = async (req, res) => {
  try {
    let classId = req.query.classId;
    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: idOf(req) }).lean();
      if (!profile || !profile.class) {
        return res.status(404).json({
          success: false,
          message: "Student class enrollment is missing",
        });
      }
      if (profile.enrollmentStatus && profile.enrollmentStatus !== "APPROVED") {
        return res.status(403).json({
          success: false,
          enrollmentStatus: profile.enrollmentStatus,
          message: "Your enrollment is pending verification before timetable access is enabled",
        });
      }
      classId = profile.class;
    }

    if (!classId) {
      return res.status(400).json({ success: false, message: "classId is required" });
    }

    if (isHod(req) && !(await departmentAccess.classIsInDepartment(req.user, classId))) {
      return res.status(403).json({
        success: false,
        message: "Class is outside your assigned department",
      });
    }

    const timetable = await Timetable.findOne({
      class: classId,
      status: "published",
    })
      .populate("entries.subject", "name code")
      .populate("entries.staff", "name")
      .lean();

    if (req.user.role === "staff" && timetable) {
      const assigned = await SubjectAssignment.find({
        staff: idOf(req),
        isActive: true,
      }).distinct("subject");

      const myId = String(idOf(req));
      const myEntries = (timetable.entries || []).filter(
        (entry) => String(entry.staff?._id || entry.staff) === myId
      );
      const hasSubjectInClass = (timetable.entries || []).some((entry) =>
        assigned.some((subject) => String(subject) === String(entry.subject?._id || entry.subject))
      );

      if (!myEntries.length && !hasSubjectInClass) {
        return res.status(403).json({
          success: false,
          message: "This timetable is not assigned to you",
        });
      }

      // Never expose unrelated faculty members' entries to another faculty user
      return res.json({
        success: true,
        timetable: {
          ...timetable,
          entries: myEntries,
        },
      });
    }

    return res.json({ success: true, timetable });
  } catch (_error) {
    return res.status(500).json({
      success: false,
      message: "Could not fetch timetable",
    });
  }
};

function filterEntriesForDayOrder(entries, dayOrder) {
  if (!Array.isArray(entries) || !dayOrder) return [];
  const hasExplicitDayOrder = entries.some(
    (e) => e.dayOrder !== undefined && e.dayOrder !== null
  );
  return entries
    .filter((entry) =>
      hasExplicitDayOrder
        ? Number(entry.dayOrder) === Number(dayOrder)
        : Number(entry.dayOrder ?? entry.weekday) === Number(dayOrder)
    )
    .sort((a, b) => {
      if ((a.period || 0) !== (b.period || 0)) {
        return (a.period || 0) - (b.period || 0);
      }
      return String(a.startTime || "").localeCompare(String(b.startTime || ""));
    });
}

exports.getTodayTimetable = async (req, res) => {
  try {
    const requestedDate = req.query.date ? toDateKey(req.query.date) : todayIST();
    if (!requestedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    const academicYear = req.query.academicYear
      ? String(req.query.academicYear).trim()
      : undefined;

    const dayInfo = await resolveDayInfo(requestedDate, { academicYear });

    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: idOf(req) })
        .populate({
          path: "class",
          select: "name course year semester section academicYear",
          populate: { path: "course", select: "name code" },
        })
        .lean();

      if (!profile || !profile.class || (profile.enrollmentStatus && profile.enrollmentStatus !== "APPROVED")) {
        const status = profile?.enrollmentStatus || "INCOMPLETE";
        return res.json({
          success: true,
          profileMissing: !profile || !profile.class,
          enrollmentStatus: status,
          ...dayInfo,
          classInfo: null,
          hasTimetable: false,
          entries: [],
          message:
            status === "PENDING_APPROVAL"
              ? "Your enrollment is awaiting administrator verification."
              : "Complete your student onboarding to view your class timetable.",
        });
      }

      if (!dayInfo.isWorkingDay || dayInfo.dayOrder === null) {
        return res.json({
          success: true,
          profileMissing: false,
          ...dayInfo,
          classInfo: profile.class,
          section: profile.section || profile.class.section || null,
          hasTimetable: false,
          entries: [],
          message: "No regular classes today.",
        });
      }

      const timetable = await Timetable.findOne({
        class: profile.class._id,
        status: "published",
      })
        .populate("entries.subject", "name code")
        .populate("entries.staff", "name")
        .lean();

      const entries = timetable
        ? filterEntriesForDayOrder(timetable.entries, dayInfo.dayOrder)
        : [];

      return res.json({
        success: true,
        profileMissing: false,
        ...dayInfo,
        classInfo: profile.class,
        section: profile.section || profile.class.section || null,
        hasTimetable: Boolean(timetable),
        entries,
      });
    }

    if (req.user.role === "staff") {
      if (!dayInfo.isWorkingDay || dayInfo.dayOrder === null) {
        return res.json({
          success: true,
          ...dayInfo,
          hasTimetable: false,
          entries: [],
          message: "No regular classes today.",
        });
      }

      const myId = String(idOf(req));
      const timetables = await Timetable.find({
        status: "published",
        "entries.staff": idOf(req),
      })
        .populate({
          path: "class",
          select: "name section academicYear semester course",
          populate: { path: "course", select: "name code" },
        })
        .populate("entries.subject", "name code")
        .populate("entries.staff", "name")
        .lean();

      const entries = [];
      for (const tt of timetables) {
        const dayEntries = filterEntriesForDayOrder(tt.entries, dayInfo.dayOrder);
        for (const entry of dayEntries) {
          if (String(entry.staff?._id || entry.staff) !== myId) continue;
          entries.push({
            ...entry,
            classId: tt.class?._id ? String(tt.class._id) : null,
            className: tt.class?.name || "Class",
            section: tt.class?.section || "",
            courseName: tt.class?.course?.name || "",
          });
        }
      }

      entries.sort((a, b) => {
        const cmp = String(a.startTime || "").localeCompare(String(b.startTime || ""));
        return cmp !== 0 ? cmp : (a.period || 0) - (b.period || 0);
      });

      return res.json({
        success: true,
        ...dayInfo,
        hasTimetable: timetables.length > 0,
        entries,
      });
    }

    if (isHod(req) || isAdmin(req)) {
      const classFilter = isHod(req) ? await departmentAccess.classesQueryFor(req.user) : {};
      const classes = await Class.find({ isActive: true, ...(classFilter || {}) })
        .populate("course", "name code")
        .sort({ year: 1, semester: 1, name: 1 })
        .lean();

      let selectedClassId = req.query.classId ? String(req.query.classId) : null;
      if (selectedClassId) {
        if (!ensureValidObjectId(selectedClassId, res, "class ID")) return;
        if (isHod(req) && !(await departmentAccess.classIsInDepartment(req.user, selectedClassId))) {
          return res.status(403).json({
            success: false,
            message: "Class is outside your assigned department",
          });
        }
      } else if (classes.length > 0) {
        const firstPublished = await Timetable.findOne({
          class: { $in: classes.map((c) => c._id) },
          status: "published",
        })
          .select("class")
          .lean();
        selectedClassId = firstPublished ? String(firstPublished.class) : String(classes[0]._id);
      }

      const selectedClass = classes.find((c) => String(c._id) === String(selectedClassId)) || null;

      if (!dayInfo.isWorkingDay || dayInfo.dayOrder === null) {
        return res.json({
          success: true,
          ...dayInfo,
          classInfo: selectedClass,
          classes,
          hasTimetable: false,
          entries: [],
          message: "No regular classes today.",
        });
      }

      const timetable = selectedClassId
        ? await Timetable.findOne({
            class: selectedClassId,
            status: "published",
          })
            .populate("entries.subject", "name code")
            .populate("entries.staff", "name")
            .lean()
        : null;

      const entries = timetable
        ? filterEntriesForDayOrder(timetable.entries, dayInfo.dayOrder)
        : [];

      return res.json({
        success: true,
        ...dayInfo,
        classInfo: selectedClass,
        classes,
        hasTimetable: Boolean(timetable),
        entries,
      });
    }

    return res.status(403).json({ success: false, message: "Access denied" });
  } catch (error) {
    console.error("Get today timetable error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load today's timetable",
    });
  }
};
