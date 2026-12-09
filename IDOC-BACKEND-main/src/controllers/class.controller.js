const { ensureValidObjectId } = require("../utils/validateObjectId");
const Class = require("../models/Class");
const departments = require("../services/departmentAccess.service");

const createClass = async (req, res) => {
  try {
    const {
      name,
      course,
      year,
      semester,
      section,
      academicYear,
    } = req.body;

    if (
      !name ||
      !course ||
      !year ||
      !semester ||
      !academicYear
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, course, year, semester and academic year are required",
      });
    }
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, course))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });

    const existingClass = await Class.findOne({
      name,
      course,
      academicYear,
    });

    if (existingClass) {
      return res.status(409).json({
        success: false,
        message: "Class already exists",
      });
    }

    const newClass = await Class.create({
      name,
      course,
      year,
      semester,
      section,
      academicYear,
    });

    return res.status(201).json({
      success: true,
      message: "Class created successfully",
      class: newClass,
    });
  } catch (error) {
    console.error("Create class error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getClasses = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.user.role === "hod") filter.course = { $in: await departments.departmentsFor(req.user) };
    const classes = await Class.find(filter)
      .populate("course", "name code")
      .sort({
        year: 1,
        semester: 1,
        name: 1,
      });

    return res.status(200).json({
      success: true,
      classes,
    });
  } catch (error) {
    console.error("Get classes error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getClassById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "class ID")) return;
    const classData = await Class.findById(req.params.id).populate(
      "course",
      "name code"
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, classData.course))) return res.status(403).json({ success: false, message: "Class is outside your HOD assignment" });

    return res.status(200).json({
      success: true,
      class: classData,
    });
  } catch (error) {
    console.error("Get class error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const updateClass = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "class ID")) return;
    const existing = await Class.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Class not found" });
    if (req.user.role === "hod" && (!(await departments.hasDepartment(req.user, existing.course)) || (req.body.course && !(await departments.hasDepartment(req.user, req.body.course))))) return res.status(403).json({ success: false, message: "Class is outside your HOD assignment" });
    Object.assign(existing, req.body);
    const classData = await existing.save();

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Class updated successfully",
      class: classData,
    });
  } catch (error) {
    console.error("Update class error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const deleteClass = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "class ID")) return;
    const classData = await Class.findById(req.params.id);

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, classData.course))) return res.status(403).json({ success: false, message: "Class is outside your HOD assignment" });
    classData.isActive = false; await classData.save();

    return res.status(200).json({
      success: true,
      message: "Class deactivated successfully",
    });
  } catch (error) {
    console.error("Delete class error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


module.exports = {
  createClass,
  getClasses,
  getClassById,
  updateClass,
  deleteClass,
};
