const mongoose = require("mongoose");
const schema = new mongoose.Schema({ notification: { type: mongoose.Schema.Types.ObjectId, ref: "Notification", required: true }, user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, readAt: { type: Date, default: Date.now } }, { timestamps: true });
schema.index({ notification: 1, user: 1 }, { unique: true });
module.exports = mongoose.model("NotificationRead", schema);
