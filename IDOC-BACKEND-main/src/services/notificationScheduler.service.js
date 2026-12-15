const Timetable = require("../models/Timetable");
const Notification = require("../models/Notification");
const { todayIST } = require("../utils/academicDate");
const { resolveDayInfo } = require("./dayOrder.service");

const zonedTime = (date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);

async function sendDailyReminders(now = new Date()) {
  const dayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const dayInfo = await resolveDayInfo(dayKey);
  if (!dayInfo.isWorkingDay) return;

  const timetables = await Timetable.find({ status: "published", entries: { $ne: [] } })
    .populate("class", "course section")
    .lean();

  for (const timetable of timetables) {
    if (!timetable.class) continue;
    const targetKey = `daily-timetable:${dayKey}:${timetable.class._id}`;
    const orderLabel = dayInfo.dayOrder ? `Day Order ${dayInfo.dayOrder} — ` : "";
    await Notification.updateOne(
      { targetKey },
      {
        $setOnInsert: {
          kind: "timetable",
          title: "Today's timetable",
          message: `${orderLabel}${dayInfo.reason || "Your published class schedule is ready for today."}`,
          class: timetable.class._id,
          section: timetable.class.section || null,
          targetKey,
          link: "/student/timetable",
          createdBy: null,
        },
      },
      { upsert: true }
    );
  }
}

let interval;
let running = false;
exports.runDailyReminders = sendDailyReminders;
exports.academicDateKey = () => todayIST();
exports.academicTime = zonedTime;
exports.start = () => {
  if (interval) return interval;
  const tick = async () => {
    if (running || zonedTime(new Date()) !== "07:00") return;
    running = true;
    try {
      await sendDailyReminders();
    } catch (error) {
      console.error("Daily timetable reminder scheduling failed:", error.message);
    } finally {
      running = false;
    }
  };
  interval = setInterval(tick, 30_000);
  interval.unref?.();
  tick();
  return interval;
};
exports.stop = () => {
  if (interval) clearInterval(interval);
  interval = undefined;
};
