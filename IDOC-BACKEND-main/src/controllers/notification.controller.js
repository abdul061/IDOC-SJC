const { ensureValidObjectId } = require("../utils/validateObjectId");
const Notification = require("../models/Notification");
const NotificationRead = require("../models/NotificationRead");
const StudentProfile = require("../models/StudentProfile");
const idOf = req => req.user?.id || req.user?._id;

exports.list = async (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ success: false, message: "Student account required" });
  const profile = await StudentProfile.findOne({ student: idOf(req) }).lean();
  if (!profile) return res.json({ success: true, notifications: [], unreadCount: 0 });
  const profileClass = String(profile.class || "").trim();
  const profileSection = String(profile.section || "").trim().toUpperCase();

  const sectionCondition = profileSection
    ? { section: { $in: [null, profileSection] } }
    : { section: null };

  const classCondition = profileClass ? { class: profileClass } : {};

  const query = {
    $or: [{ class: null }, { ...classCondition, ...sectionCondition }],
  };
  const [notifications, reads] = await Promise.all([Notification.find(query).sort({ createdAt: -1 }).limit(100).lean(), NotificationRead.find({ user: idOf(req) }).select("notification").lean()]);
  const readIds = new Set(reads.map(read => String(read.notification)));
  const result = notifications.map(item => ({ ...item, read: readIds.has(String(item._id)) }));
  return res.json({ success: true, notifications: result, unreadCount: result.filter(item => !item.read).length });
};

exports.markRead = async (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ success: false, message: "Student account required" });
  if (!ensureValidObjectId(req.params.id, res, "notification ID")) return;
  const notification = await Notification.findById(req.params.id).lean();
  if (!notification) return res.status(404).json({ success: false, message: "Notification not found" });
  const profile = await StudentProfile.findOne({ student: idOf(req) }).lean();
  const profileClass = String(profile?.class || "").trim();
  const profileSection = String(profile?.section || "").trim().toUpperCase();
  const notificationClass = String(notification.class || "").trim();
  const notificationSection = String(notification.section || "").trim().toUpperCase();
  const classMatches = notification.class == null || profileClass === notificationClass;
  const sectionMatches = !notificationSection || notificationSection === profileSection;
  const matches = classMatches && sectionMatches;
  if (!matches) return res.status(403).json({ success: false, message: "Notification is not available to your class" });
  await NotificationRead.updateOne({ notification: notification._id, user: idOf(req) }, { $setOnInsert: { readAt: new Date() } }, { upsert: true });
  return res.json({ success: true });
};
