const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  hod: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
schema.index({ hod: 1, department: 1 }, { unique: true });
module.exports = mongoose.model("HODDepartment", schema);
