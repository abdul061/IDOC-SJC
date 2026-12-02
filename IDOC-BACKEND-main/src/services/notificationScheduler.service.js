const Class = require("../models/Class");
const Timetable = require("../models/Timetable");
const AcademicCalendar = require("../models/AcademicCalendar");
const CalendarException = require("../models/CalendarException");
const Notification = require("../models/Notification");

const dateParts = date => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
};
const zonedTime = date => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);

async function sendDailyReminders(now = new Date()) {
  const parts = dateParts(now); const dayKey = `${parts.year}-${parts.month}-${parts.day}`;
  const date = new Date(`${dayKey}T00:00:00.000Z`); const weekday = date.getUTCDay();
  const timetables = await Timetable.find({ status: "published", entries: { $ne: [] } }).populate("class", "course section").lean();
  for (const timetable of timetables) {
    if (!timetable.class) continue;
    let calendar = await AcademicCalendar.findOne({ published: true, department: timetable.class.course, semesterStart: { $lte: date }, semesterEnd: { $gte: date } }).lean();
    if (!calendar) calendar = await AcademicCalendar.findOne({ published: true, department: null, semesterStart: { $lte: date }, semesterEnd: { $gte: date } }).lean();
    if (!calendar) continue;
    const baseException = { calendar: calendar._id, date, cancelledAt: null, published: true };
    let exception = null;
    if (timetable.class.section) exception = await CalendarException.findOne({ ...baseException, section: timetable.class.section }).lean();
    if (!exception) exception = await CalendarException.findOne({ ...baseException, section: null }).lean();
    const working = exception ? exception.kind === "special-working-day" : calendar.workingWeekdays.includes(weekday);
    if (!working) continue;
    const targetKey = `daily-timetable:${dayKey}:${timetable.class._id}`;
    await Notification.updateOne({ targetKey }, { $setOnInsert: { kind: "timetable", title: "Today's timetable", message: exception?.title || "Your published class schedule is ready for today.", class: timetable.class._id, section: timetable.class.section || null, targetKey, link: "/student/timetable", createdBy: null } }, { upsert: true });
  }
}

let interval;
let running = false;
exports.runDailyReminders = sendDailyReminders;
exports.academicDateKey = date => { const parts = dateParts(date); return `${parts.year}-${parts.month}-${parts.day}`; };
exports.academicTime = zonedTime;
exports.start = () => {
  if (interval) return interval;
  const tick = async () => {
    if (running || zonedTime(new Date()) !== "07:00") return;
    running = true;
    try { await sendDailyReminders(); } catch (error) { console.error("Daily timetable reminder scheduling failed:", error.message); }
    finally { running = false; }
  };
  interval = setInterval(tick, 30_000); interval.unref?.();
  tick();
  return interval;
};
exports.stop = () => { if (interval) clearInterval(interval); interval = undefined; };
