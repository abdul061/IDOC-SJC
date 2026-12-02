const mongoose = require("mongoose");

const academicCalendarSchema = new mongoose.Schema({
  academicYear: { type: String, required: true, trim: true },
  semesterStart: { type: Date, required: true },
  semesterEnd: { type: Date, required: true },
  timezone: { type: String, default: "Asia/Kolkata" },
  workingWeekdays: { type: [Number], default: [1, 2, 3, 4, 5] },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
  published: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
academicCalendarSchema.index({ academicYear: 1, department: 1 }, { unique: true });
module.exports = mongoose.model("AcademicCalendar", academicCalendarSchema);
