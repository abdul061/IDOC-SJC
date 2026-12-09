const { ensureValidObjectId } = require("../utils/validateObjectId");
const StaffDepartment = require("../models/StaffDepartment");
const User = require("../models/User");
const Course = require("../models/Course");
const access = require("../services/departmentAccess.service");
exports.list = async (req, res) => {
  const filter = {};
  if (req.user.role === "hod") {
    const departmentId = req.query.departmentId;
    if (!departmentId || !(await access.hasDepartment(req.user, departmentId))) return res.status(403).json({ success: false, message: "Select a department assigned to your HOD account" });
    filter.department = departmentId;
  } else if (req.user.role === "staff") filter.staff = access.idOf(req.user);
  else if (req.query.departmentId) filter.department = req.query.departmentId;
  return res.json({ success: true, assignments: await StaffDepartment.find(filter).populate("staff", "_id name email role isActive").populate("department", "_id name code").sort({ createdAt: -1 }).lean() });
};
exports.create = async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Only admin can authorize staff departments" });
  const { staffId, departmentId } = req.body;
  if (!staffId || !departmentId) return res.status(400).json({ success: false, message: "staffId and departmentId are required" });
  const [staff, department] = await Promise.all([User.findOne({ _id: staffId, role: "staff" }).select("_id"), Course.findById(departmentId).select("_id")]);
  if (!staff || !department) return res.status(404).json({ success: false, message: "Staff or department not found" });
  try { const assignment = await StaffDepartment.create({ staff: staffId, department: departmentId, assignedBy: access.idOf(req.user) }); return res.status(201).json({ success: true, assignment }); }
  catch (error) { return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message: error.code === 11000 ? "Staff member is already authorized for this department" : "Could not authorize staff member" }); }
};
exports.remove = async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Only admin can change staff department authorization" });
  if (!ensureValidObjectId(req.params.id, res, "assignment ID")) return;
  const result = await StaffDepartment.findByIdAndDelete(req.params.id);
  return result ? res.json({ success: true }) : res.status(404).json({ success: false, message: "Assignment not found" });
};
