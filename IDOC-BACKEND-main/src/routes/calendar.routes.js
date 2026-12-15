const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const requireAdmin = require("../middleware/admin.middleware");
const c = require("../controllers/calendar.controller");

const router = express.Router();

router.use(authenticateUser);

// Admin-only Day Order configuration & preview
router.get("/day-order-settings", requireAdmin, c.getDayOrderSettings);
router.post("/day-order-settings", requireAdmin, c.saveDayOrderSettings);
router.put("/day-order-settings", requireAdmin, c.saveDayOrderSettings);
router.get("/day-order-preview", requireAdmin, c.getDayOrderPreview);

// Admin-only institutional dashboard stats & calendar entry management
router.get("/admin/stats", requireAdmin, c.getAdminDashboardStats);
router.post("/calendar/entries", requireAdmin, c.createCalendarEntry);
router.put("/calendar/entries/:id", requireAdmin, c.updateCalendarEntry);
router.patch("/calendar/entries/:id", requireAdmin, c.updateCalendarEntry);
router.delete("/calendar/entries/:id", requireAdmin, c.deleteCalendarEntry);
router.put("/calendar/working-weekdays", requireAdmin, c.saveWorkingWeekdays);

// Authoritative shared calendar & day-order read endpoints (all authenticated roles)
router.get("/day-order", c.getCurrentDayOrder);
router.get("/academic-calendar-by-date", c.getAcademicCalendarByDate);
router.get("/calendar/month", c.getMonthCalendar);
router.get("/calendar/events", c.listUpcomingEvents);
router.get("/day-status", c.dayStatus);
router.get("/today-timetable", c.getTodayTimetable);

// Academic calendar & exceptions (controller enforces admin vs department-scoped HOD)
router.get("/calendars", c.listCalendars);
router.post("/calendars", c.createCalendar);
router.post("/calendars/:id/publish", c.publishCalendar);
router.get("/exceptions", c.listExceptions);
router.post("/exceptions", c.addException);
router.post("/exceptions/:id/publish", c.publishException);
router.post("/exceptions/:id/cancel", c.cancelException);

// Announcements & department activity
router.get("/announcements", c.listAnnouncements);
router.post("/announcements", c.createAnnouncement);
router.get("/activity", c.departmentActivity);

// Timetable management & retrieval
router.get("/timetable", c.getTimetable);
router.put("/timetable", c.saveTimetable);
router.post("/timetable/:id/publish", c.publishTimetable);

module.exports = router;
