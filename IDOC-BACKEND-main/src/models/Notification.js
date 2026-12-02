const mongoose = require("mongoose");
const notificationSchema = new mongoose.Schema({
  kind: { type: String, enum: ["material", "question", "timetable", "holiday", "special-working-day", "announcement"], required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  message: { type: String, default: "", maxlength: 1000 },
  class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null, index: true },
  section: { type: String, default: null },
  targetKey: { type: String, required: true, unique: true },
  link: { type: String, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });
notificationSchema.index({ class: 1, createdAt: -1 });
module.exports = mongoose.model("Notification", notificationSchema);
