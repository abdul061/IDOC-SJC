const AcademicCalendar = require("../models/AcademicCalendar");
const CalendarException = require("../models/CalendarException");
const Timetable = require("../models/Timetable");
const StudentProfile = require("../models/StudentProfile");
const SubjectAssignment = require("../models/subjectAssignment.model");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const Notification = require("../models/Notification");
const departmentAccess = require("../services/departmentAccess.service");
const crypto = require("crypto");

const idOf = req => req.user?.id || req.user?._id;
const manager = req => ["staff", "hod", "admin"].includes(req.user?.role);
const toDay = value => { const date = new Date(value); date.setUTCHours(0, 0, 0, 0); return date; };

exports.createCalendar = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can create calendars" });
    const { academicYear, semesterStart, semesterEnd, workingWeekdays = [1, 2, 3, 4, 5], timezone = "Asia/Kolkata" } = req.body;
    if (!academicYear || !semesterStart || !semesterEnd || new Date(semesterStart) >= new Date(semesterEnd) || workingWeekdays.some(d => !Number.isInteger(d) || d < 0 || d > 6)) return res.status(400).json({ success: false, message: "Valid year, date range and weekdays (0–6) are required" });
    let department = req.body.department || null;
    if (req.user.role === "hod") {
      const departments = await departmentAccess.departmentsFor(req.user);
      if (!department && departments.length === 1) department = departments[0];
      if (!department || !departments.some(id => String(id) === String(department))) return res.status(403).json({ success: false, message: "Select a department assigned to your HOD account" });
    }
    const calendar = await AcademicCalendar.create({ academicYear, semesterStart, semesterEnd, workingWeekdays, timezone: "Asia/Kolkata", createdBy: idOf(req), department });
    return res.status(201).json({ success: true, calendar });
  } catch (error) { return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message: error.code === 11000 ? "Calendar already exists for this year" : "Could not create calendar" }); }
};

exports.listCalendars = async (req, res) => {
  let filter = {};
  if (req.user.role === "student") {
    const profile = await StudentProfile.findOne({ student: idOf(req) }).populate("class", "course").lean();
    if (!profile?.class?.course) return res.json({ success: true, calendars: [] });
    filter = { published: true, department: profile.class.course };
  } else if (req.user.role === "hod") {
    filter = { department: { $in: await departmentAccess.departmentsFor(req.user) } };
  } else if (req.user.role === "staff") {
    const subjects = await SubjectAssignment.find({ staff: idOf(req), isActive: true }).distinct("subject");
    const classIds = await Subject.find({ _id: { $in: subjects } }).distinct("class");
    const departments = await Class.find({ _id: { $in: classIds } }).distinct("course");
    filter = { published: true, department: { $in: departments } };
  }
  if (req.query.departmentId && req.user.role !== "student") {
    if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, req.query.departmentId))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });
    filter.department = req.query.departmentId;
  }
  return res.json({ success: true, calendars: await AcademicCalendar.find(filter).sort({ semesterStart: -1 }).lean() });
};

exports.publishCalendar = async (req, res) => {
  if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can publish calendars" });
  const calendar = await AcademicCalendar.findById(req.params.id);
  if (!calendar) return res.status(404).json({ success: false, message: "Calendar not found" });
  if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, calendar.department))) return res.status(403).json({ success: false, message: "Calendar is outside your HOD assignment" });
  calendar.published = true; await calendar.save();
  return res.json({ success: true, calendar });
};

exports.addException = async (req, res) => {
  try {
    if (!manager(req)) return res.status(403).json({ success: false, message: "Calendar management permission required" });
    const { date, title, calendarId, kind, section, description = "" } = req.body;
    if (!date || !title || !calendarId || !["holiday", "special-working-day"].includes(kind)) return res.status(400).json({ success: false, message: "Date, title, calendar and valid exception kind are required" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || Number.isNaN(new Date(`${date}T00:00:00.000Z`).getTime())) return res.status(400).json({ success: false, message: "Date must use YYYY-MM-DD" });
    const calendar = await AcademicCalendar.findById(calendarId);
    if (!calendar) return res.status(404).json({ success: false, message: "Calendar not found" });
    const exceptionDate = toDay(date);
    if (exceptionDate < toDay(calendar.semesterStart) || exceptionDate > toDay(calendar.semesterEnd)) return res.status(400).json({ success: false, message: "Exception date must be within the calendar range" });
    const normalizedSection = section ? String(section).trim().toUpperCase() : null;
    if (normalizedSection && !(await Class.exists({ course: calendar.department, section: normalizedSection }))) return res.status(400).json({ success: false, message: "Section does not exist in this department" });
    if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, calendar.department))) return res.status(403).json({ success: false, message: "Calendar is outside your HOD assignment" });
    if (req.user.role === "staff") {
      const subjects = await SubjectAssignment.find({ staff: idOf(req), isActive: true }).distinct("subject");
      const classIds = await Subject.find({ _id: { $in: subjects } }).distinct("class");
      if (!(await Class.exists({ _id: { $in: classIds }, course: calendar.department }))) return res.status(403).json({ success: false, message: "Calendar is outside your assigned subjects" });
    }
    const existing = await CalendarException.findOne({ calendar: calendarId, date: exceptionDate, section: normalizedSection, cancelledAt: null });
    if (existing) return res.status(409).json({ success: false, message: "An exception already exists for this date and section" });
    const exception = await CalendarException.create({ date: exceptionDate, title, description, calendar: calendarId, kind, section: normalizedSection, published: false, createdBy: idOf(req) });
    return res.status(201).json({ success: true, exception });
  } catch (error) { return res.status(500).json({ success: false, message: "Could not save calendar exception" }); }
};

exports.listExceptions = async (req, res) => {
  const query = { cancelledAt: null };
  if (req.user.role === "student") {
    const profile = await StudentProfile.findOne({ student: idOf(req) }).populate("class", "course").lean();
    query.published = true;
    if (!profile?.class?.course) return res.json({ success: true, exceptions: [] });
    query.$or = [{ section: null }, { section: String(profile.section || "").toUpperCase() }];
    const calendars = await AcademicCalendar.find({ $or: [{ department: profile.class.course }, { department: null }] }).distinct("_id");
    if (req.query.calendarId && !calendars.some(id => String(id) === String(req.query.calendarId))) return res.status(403).json({ success: false, message: "Calendar is not available to your class" });
    query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
  } else if (req.user.role === "hod") {
    const calendars = await AcademicCalendar.find({ department: { $in: await departmentAccess.departmentsFor(req.user) } }).distinct("_id");
    if (req.query.calendarId && !calendars.some(id => String(id) === String(req.query.calendarId))) return res.status(403).json({ success: false, message: "Calendar is outside your HOD assignment" });
    query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
  } else if (req.user.role === "staff") {
    const subjects = await SubjectAssignment.find({ staff: idOf(req), isActive: true }).distinct("subject");
    const classIds = await Subject.find({ _id: { $in: subjects } }).distinct("class");
    const departments = await Class.find({ _id: { $in: classIds } }).distinct("course");
    const calendars = await AcademicCalendar.find({ department: { $in: departments } }).distinct("_id");
    if (req.query.calendarId && !calendars.some(id => String(id) === String(req.query.calendarId))) return res.status(403).json({ success: false, message: "Calendar is outside your subject assignments" });
    query.calendar = { $in: req.query.calendarId ? [req.query.calendarId] : calendars };
  } else if (req.query.calendarId) query.calendar = req.query.calendarId;
  if (req.user.role === "student" || req.user.role === "hod" || req.user.role === "staff") {
    if (req.query.calendarId && query.calendar.$in?.length !== 1) return res.status(403).json({ success: false, message: "Calendar is not available" });
  }
  if (req.query.from || req.query.to) query.date = { ...(req.query.from ? { $gte: toDay(req.query.from) } : {}), ...(req.query.to ? { $lte: toDay(req.query.to) } : {}) };
  return res.json({ success: true, exceptions: await CalendarException.find(query).sort({ date: 1 }).lean() });
};

exports.publishException = async (req, res) => {
  const exception = await CalendarException.findById(req.params.id).populate("calendar", "department");
  if (!exception) return res.status(404).json({ success: false, message: "Calendar exception not found" });
  if (exception.cancelledAt) return res.status(409).json({ success: false, message: "Cancelled calendar exceptions cannot be published" });
  if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can publish calendar changes" });
  if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, exception.calendar.department))) return res.status(403).json({ success: false, message: "Calendar is outside your HOD assignment" });
  exception.published = true; await exception.save();
  const classIds = await Class.find({ course: exception.calendar.department }).distinct("_id");
  const targets = await Class.find({ _id: { $in: classIds }, ...(exception.section ? { section: exception.section } : {}) }).select("_id section").lean();
  await Notification.bulkWrite(targets.map(klass => ({ updateOne: { filter: { targetKey: `calendar:${exception._id}:${klass._id}` }, update: { $setOnInsert: { kind: exception.kind, title: exception.title, message: exception.description, class: klass._id, section: exception.section || null, targetKey: `calendar:${exception._id}:${klass._id}`, link: "/student/timetable", createdBy: idOf(req) } }, upsert: true } }))).catch(() => {});
  return res.json({ success: true, exception });
};

exports.createAnnouncement = async (req, res) => {
  if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can publish announcements" });
  const { departmentId, title, message = "", section = null } = req.body;
  if (!departmentId || !title || String(title).length > 200 || String(message).length > 1000) return res.status(400).json({ success: false, message: "Department and a title (up to 200 characters) are required" });
  if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, departmentId))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });
  const classes = await Class.find({ course: departmentId, ...(section ? { section: String(section).toUpperCase() } : {}) }).select("_id section").lean();
  if (!classes.length) return res.status(404).json({ success: false, message: "No classes are available for this announcement" });
  const announcementId = crypto.randomUUID();
  await Notification.bulkWrite(classes.map(klass => {
    const targetKey = `announcement:${announcementId}:${klass._id}`;
    return { updateOne: { filter: { targetKey }, update: { $setOnInsert: { kind: "announcement", title: String(title).trim(), message: String(message).trim(), class: klass._id, section: section ? String(section).toUpperCase() : null, targetKey, link: "/student/notifications", createdBy: idOf(req) } }, upsert: true } };
  }));
  return res.status(201).json({ success: true, announcementId, recipients: classes.length });
};

exports.departmentActivity = async (req, res) => {
  if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can view department activity" });
  const departmentId = req.query.departmentId;
  if (!departmentId) return res.status(400).json({ success: false, message: "departmentId is required" });
  if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, departmentId))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });
  const classes = await Class.find({ course: departmentId }).distinct("_id");
  const activity = await Notification.find({ class: { $in: classes } }).sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ success: true, activity });
};

exports.cancelException = async (req, res) => {
  if (!manager(req)) return res.status(403).json({ success: false, message: "Calendar management permission required" });
  const exception = await CalendarException.findById(req.params.id).populate("calendar", "department");
  if (!exception) return res.status(404).json({ success: false, message: "Calendar exception not found" });
  if (req.user.role === "hod" && !(await departmentAccess.hasDepartment(req.user, exception.calendar.department))) return res.status(403).json({ success: false, message: "Calendar is outside your HOD assignment" });
  if (req.user.role === "staff") return res.status(403).json({ success: false, message: "Only HOD or admin can cancel a published calendar exception" });
  exception.cancelledAt = new Date(); await exception.save();
  return res.json({ success: true, exception });
};

exports.dayStatus = async (req, res) => {
  try {
    const date = toDay(req.query.date || new Date());
    let profile = null; let departmentScope = {};
    if (req.user.role === "student") {
      profile = await StudentProfile.findOne({ student: idOf(req) }).populate("class", "course").lean();
      if (!profile?.class?.course) return res.json({ success: true, date, isWorkingDay: false, reason: "Student class enrollment is missing" });
      departmentScope = { $or: [{ department: profile.class.course }, { department: null }] };
    } else if (req.user.role === "hod") departmentScope = { department: { $in: await departmentAccess.departmentsFor(req.user) } };
    else if (req.query.departmentId) departmentScope = { department: req.query.departmentId };
    const calendar = await AcademicCalendar.findOne({ published: true, ...departmentScope, semesterStart: { $lte: date }, semesterEnd: { $gte: date } }).lean();
    if (!calendar) return res.json({ success: true, date, isWorkingDay: false, reason: "No published academic calendar" });
    const exceptionQuery = { calendar: calendar._id, date, cancelledAt: null, published: true };
    const section = String(profile?.section || "").toUpperCase();
    const exception = profile
      ? await CalendarException.findOne({ ...exceptionQuery, section }).lean() || await CalendarException.findOne({ ...exceptionQuery, section: null }).lean()
      : await CalendarException.findOne(exceptionQuery).sort({ createdAt: -1 }).lean();
    const isWorkingDay = exception ? exception.kind === "special-working-day" : calendar.workingWeekdays.includes(date.getUTCDay());
    return res.json({ success: true, date, isWorkingDay, reason: exception?.title || (isWorkingDay ? "Regular working day" : "Weekly holiday"), calendarId: calendar._id, exception });
  } catch (_error) { return res.status(500).json({ success: false, message: "Could not calculate working-day status" }); }
};

const validateEntries = entries => {
  const problems = [];
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    if (a.startTime >= a.endTime) problems.push(`Period ${a.period}: end time must follow start time`);
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (a.weekday === b.weekday && a.startTime < b.endTime && b.startTime < a.endTime) problems.push(`Overlapping periods ${a.period} and ${b.period} on weekday ${a.weekday}`);
    }
  }
  return problems;
};

exports.saveTimetable = async (req, res) => {
  try {
    if (!manager(req)) return res.status(403).json({ success: false, message: "Timetable management permission required" });
    const { classId, academicYear, semester, entries = [] } = req.body;
    if (!classId || !academicYear || !semester || !Array.isArray(entries)) return res.status(400).json({ success: false, message: "Class, academic year, semester and entries are required" });
    if (req.user.role === "hod" && !(await departmentAccess.classIsInDepartment(req.user, classId))) return res.status(403).json({ success: false, message: "Class is outside your assigned department" });
    if (req.user.role === "staff") {
      const assignedSubjects = await SubjectAssignment.find({ staff: idOf(req), isActive: true }).distinct("subject");
      const assignedClasses = await Subject.find({ _id: { $in: assignedSubjects } }).distinct("class");
      if (!assignedClasses.some(id => String(id) === String(classId))) return res.status(403).json({ success: false, message: "Class is outside your subject assignments" });
    }
    const conflicts = validateEntries(entries);
    for (const entry of entries) {
      const Subject = require("../models/Subject");
      const subject = await Subject.findById(entry.subject).select("class").lean();
      if (!subject || String(subject.class) !== String(classId)) conflicts.push(`Subject ${entry.subject} does not belong to this class`);
      const assigned = await SubjectAssignment.exists({ subject: entry.subject, staff: entry.staff, isActive: true });
      if (!assigned) conflicts.push(`Staff member ${entry.staff} is not assigned to subject ${entry.subject}`);
      const sameTeacher = await Timetable.findOne({ status: "published", "entries.staff": entry.staff, class: { $ne: classId } }).lean();
      if (sameTeacher?.entries?.some(e => e.staff.toString() === entry.staff && e.weekday === entry.weekday && e.startTime < entry.endTime && entry.startTime < e.endTime)) conflicts.push(`Staff member ${entry.staff} has an overlapping published class`);
    }
    if (conflicts.length) return res.status(409).json({ success: false, conflicts });
    let timetable = await Timetable.findOne({ class: classId });
    if (!timetable) timetable = new Timetable({ class: classId, academicYear, semester, updatedBy: idOf(req) });
    timetable.academicYear = academicYear; timetable.semester = semester; timetable.draftEntries = entries; timetable.hasDraft = true; timetable.updatedBy = idOf(req);
    await timetable.save();
    return res.json({ success: true, timetable });
  } catch (error) { return res.status(400).json({ success: false, message: error.message || "Could not save timetable" }); }
};

exports.publishTimetable = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can publish timetables" });
    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) return res.status(404).json({ success: false, message: "Timetable not found" });
    if (req.user.role === "hod" && !(await departmentAccess.classIsInDepartment(req.user, timetable.class))) return res.status(403).json({ success: false, message: "Timetable is outside your assigned department" });
    const entriesToPublish = timetable.hasDraft ? timetable.draftEntries : timetable.entries;
    if (!entriesToPublish.length) return res.status(400).json({ success: false, message: "Cannot publish an empty timetable" });
    const conflicts = validateEntries(entriesToPublish);
    for (const entry of entriesToPublish) {
      const clashes = await Timetable.find({ _id: { $ne: timetable._id }, status: "published", "entries.staff": entry.staff, "entries.weekday": entry.weekday }).select("entries").lean();
      if (clashes.some(row => row.entries.some(other => String(other.staff) === String(entry.staff) && other.weekday === entry.weekday && other.startTime < entry.endTime && entry.startTime < other.endTime))) conflicts.push(`Staff member ${entry.staff} has an overlapping published class`);
    }
    if (conflicts.length) return res.status(409).json({ success: false, conflicts });
    timetable.entries = entriesToPublish; timetable.draftEntries = []; timetable.hasDraft = false; timetable.status = "published";
    const revision = timetable.publicationHistory.length + 1;
    timetable.publicationHistory.push({ publishedBy: idOf(req), publishedAt: new Date(), revision, academicYear: timetable.academicYear, semester: timetable.semester, entries: entriesToPublish }); await timetable.save();
    const classData = await Class.findById(timetable.class).select("section").lean();
    await Notification.updateOne({ targetKey: `timetable:${timetable._id}:r${revision}` }, { $setOnInsert: { kind: "timetable", title: "Timetable updated", message: `Revision ${revision} is published.`, class: timetable.class, section: classData?.section || null, targetKey: `timetable:${timetable._id}:r${revision}`, link: "/student/timetable", createdBy: idOf(req) } }, { upsert: true }).catch(() => {});
    return res.json({ success: true, timetable });
  } catch (_error) { return res.status(500).json({ success: false, message: "Could not publish timetable" }); }
};

exports.getTimetable = async (req, res) => {
  try {
    let classId = req.query.classId;
    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: idOf(req) }).lean();
      if (!profile) return res.status(404).json({ success: false, message: "Student class enrollment is missing" });
      classId = profile.class;
    }
    if (!classId) return res.status(400).json({ success: false, message: "classId is required" });
    if (req.user.role === "hod" && !(await departmentAccess.classIsInDepartment(req.user, classId))) return res.status(403).json({ success: false, message: "Class is outside your assigned department" });
    const timetable = await Timetable.findOne({ class: classId, status: "published" }).populate("entries.subject", "name code").populate("entries.staff", "name").lean();
    if (req.user.role === "staff" && timetable) {
      const assigned = await SubjectAssignment.find({ staff: idOf(req), isActive: true }).distinct("subject");
      if (!timetable.entries.some(entry => assigned.some(subject => String(subject) === String(entry.subject?._id || entry.subject)))) return res.status(403).json({ success: false, message: "This timetable is not assigned to you" });
    }
    return res.json({ success: true, timetable });
  } catch (_error) { return res.status(500).json({ success: false, message: "Could not fetch timetable" }); }
};
