const mongoose = require("mongoose");

const calendarExceptionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, index: true },
    dateKey: { type: String, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    kind: {
      type: String,
      enum: ["holiday", "special-working-day", "working-day"],
      required: true,
    },
    status: {
      type: String,
      enum: ["WORKING", "HOLIDAY", "SPECIAL_WORKING"],
      default: null,
    },
    eventName: { type: String, default: "", trim: true },
    holidayName: { type: String, default: "", trim: true },
    reason: { type: String, default: "", trim: true },
    category: { type: String, default: "", trim: true },
    calendar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicCalendar",
      required: true,
      index: true,
    },
    section: { type: String, default: null, uppercase: true },
    published: { type: Boolean, default: false },
    cancelledAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

calendarExceptionSchema.index({ calendar: 1, date: 1, section: 1 });
calendarExceptionSchema.index(
  { calendar: 1, dateKey: 1, section: 1 },
  {
    unique: true,
    partialFilterExpression: {
      cancelledAt: null,
      dateKey: { $type: "string" },
    },
  }
);

module.exports = mongoose.model("CalendarException", calendarExceptionSchema);
