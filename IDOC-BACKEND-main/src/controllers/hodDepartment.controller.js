const { ensureValidObjectId } = require("../utils/validateObjectId");
const HODDepartment = require("../models/HODDepartment");
const User = require("../models/User");
const Course = require("../models/Course");
const access = require("../services/departmentAccess.service");
exports.list = async (req, res) => {
  const filter = req.user.role === "admin" && req.query.hodId ? { hod: req.query.hodId } : { hod: access.idOf(req.user) };
  return res.json({ success: true, assignments: await HODDepartment.find(filter).populate("hod", "name email").populate("department", "name code").sort({ createdAt: -1 }).lean() });
};
exports.create = async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Only an administrator can assign HOD departments" });
  const { hodId, departmentId } = req.body;
  if (!hodId || !departmentId) return res.status(400).json({ success: false, message: "hodId and departmentId are required" });
  const [hod, department] = await Promise.all([User.findOne({ _id: hodId, role: "hod" }).select("_id"), Course.findById(departmentId).select("_id")]);
  if (!hod || !department) return res.status(404).json({ success: false, message: "HOD or department not found" });
  try {
    const assignment = await HODDepartment.create({ hod: hodId, department: departmentId, assignedBy: access.idOf(req.user) });
    return res.status(201).json({ success: true, assignment });
  } catch (error) { return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message: error.code === 11000 ? "Department is already assigned to this HOD" : "Could not assign department" }); }
};
exports.remove = async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Only an administrator can remove HOD departments" });
  if (!ensureValidObjectId(req.params.id, res, "assignment ID")) return;
  const result = await HODDepartment.findByIdAndDelete(req.params.id);
  return result ? res.json({ success: true }) : res.status(404).json({ success: false, message: "Assignment not found" });
};
