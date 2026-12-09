const { ensureValidObjectId } = require("../utils/validateObjectId");
const SubjectAssignment = require("../models/subjectAssignment.model");
const Subject = require("../models/Subject");
const User = require("../models/User");
const Class = require("../models/Class");
const departmentAccess = require("../services/departmentAccess.service");
const StaffDepartment = require("../models/StaffDepartment");

const getAssignments = async (req, res) => {
  try {
    let filter = { isActive: true };
    if (req.user.role === "hod") {
      const departments = await departmentAccess.departmentsFor(req.user);
      const classes = await Class.find({ course: { $in: departments } }).distinct("_id");
      const subjects = await Subject.find({ class: { $in: classes } }).distinct("_id");
      filter.subject = { $in: subjects };
    }
    const assignments = await SubjectAssignment.find(filter)
      .populate("subject")
      .populate("staff", "_id name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      assignments,
    });
  } catch (error) {
    console.error("Get assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignments",
    });
  }
};

const createAssignment = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can manage staff assignments" });
    const { subjectId, staffId } = req.body;

    if (!subjectId || !staffId) {
      return res.status(400).json({
        success: false,
        message: "Subject and staff are required",
      });
    }

    const subject = await Subject.findById(subjectId);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }
    if (req.user.role === "hod") {
      const klass = await Class.findById(subject.class).select("course").lean();
      if (!klass || !(await departmentAccess.hasDepartment(req.user, klass.course))) return res.status(403).json({ success: false, message: "Subject is outside your assigned department" });
      if (!(await StaffDepartment.exists({ staff: staffId, department: klass.course }))) return res.status(403).json({ success: false, message: "Staff member is not authorized for this department" });
    }

    const staff = await User.findById(staffId);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff not found",
      });
    }

    if (staff.role !== "staff") {
      return res.status(400).json({
        success: false,
        message: "Selected user is not a staff member",
      });
    }

    if (staff.isActive === false) {
      return res.status(400).json({
        success: false,
        message: "Selected staff account is inactive",
      });
    }

    const existing = await SubjectAssignment.findOne({
      subject: subjectId,
      staff: staffId,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "This staff member is already assigned to this subject",
      });
    }

    const assignment = await SubjectAssignment.create({
      subject: subjectId,
      staff: staffId,
    });

    const populatedAssignment =
      await SubjectAssignment.findById(assignment._id)
        .populate("subject")
        .populate("staff", "_id name email role");

    return res.status(201).json({
      success: true,
      message: "Subject assigned successfully",
      assignment: populatedAssignment,
    });
  } catch (error) {
    console.error("Create assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment",
    });
  }
};

const deleteAssignment = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only HOD or admin can manage staff assignments" });
    const { id } = req.params;
    if (!ensureValidObjectId(id, res, "assignment ID")) return;

    const assignment =
      await SubjectAssignment.findById(id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }
    if (req.user.role === "hod") {
      const subject = await Subject.findById(assignment.subject).select("class").lean();
      const klass = subject && await Class.findById(subject.class).select("course").lean();
      if (!klass || !(await departmentAccess.hasDepartment(req.user, klass.course))) return res.status(403).json({ success: false, message: "Assignment is outside your assigned department" });
    }

    assignment.isActive = false;
    await assignment.save();

    return res.status(200).json({
      success: true,
      message: "Assignment removed successfully",
    });
  } catch (error) {
    console.error("Delete assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove assignment",
    });
  }
};

const getMyAssignments = async (req, res) => {
  try {
    const staffId = req.user?._id || req.user?.id;

    if (!staffId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const assignments = await SubjectAssignment.find({
      staff: staffId,
      isActive: true,
    })
      .populate("subject")
      .populate("staff", "_id name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      assignments,
    });
  } catch (error) {
    console.error("Get my assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your assignments",
    });
  }
};

module.exports = {
  getAssignments,
  createAssignment,
  deleteAssignment,
  getMyAssignments,
};
