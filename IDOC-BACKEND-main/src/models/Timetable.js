const mongoose = require("mongoose");

const entrySchema = new mongoose.Schema(
  {
    weekday: { type: Number, min: 0, max: 6, required: true },
    dayOrder: { type: Number, min: 1, max: 6, default: null },
    period: { type: Number, min: 1, required: true },
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    classroom: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const publicationSchema = new mongoose.Schema(
  {
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    publishedAt: Date,
    revision: Number,
    academicYear: String,
    semester: Number,
    entries: { type: [entrySchema], default: [] },
  },
  { _id: true }
);

const timetableSchema = new mongoose.Schema(
  {
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
    academicYear: { type: String, required: true },
    semester: { type: Number, required: true },
    entries: { type: [entrySchema], default: [] },
    draftEntries: { type: [entrySchema], default: [] },
    hasDraft: { type: Boolean, default: false },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    publicationHistory: { type: [publicationSchema], default: [] },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

timetableSchema.index({ class: 1, status: 1 });

module.exports = mongoose.model("Timetable", timetableSchema);
