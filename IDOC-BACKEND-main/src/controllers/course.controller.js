const { ensureValidObjectId } = require("../utils/validateObjectId");
const Course = require("../models/Course");
const departments = require("../services/departmentAccess.service");

const createCourse = async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.role !== "hod") return res.status(403).json({ success: false, message: "Only admin or HOD can create courses" });
    const {
      name,
      code,
      description,
      durationYears,
    } = req.body;

    if (!name || !code || !durationYears) {
      return res.status(400).json({
        success: false,
        message: "Name, code and duration are required",
      });
    }

    const existingCourse = await Course.findOne({
      code: code.toUpperCase(),
    });

    if (existingCourse) {
      return res.status(409).json({
        success: false,
        message: "Course already exists",
      });
    }

    const course = await Course.create({
      name,
      code,
      description,
      durationYears,
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course,
    });
  } catch (error) {
    console.error("Create course error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getCourses = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.user.role === "hod") filter._id = { $in: await departments.departmentsFor(req.user) };
    const courses = await Course.find(filter).sort({
      name: 1,
    });

    return res.status(200).json({
      success: true,
      courses,
    });
  } catch (error) {
    console.error("Get courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getCourseById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "course ID")) return;
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, course._id))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });

    return res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    console.error("Get course error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const updateCourse = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "course ID")) return;
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, req.params.id))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course,
    });
  } catch (error) {
    console.error("Update course error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const deleteCourse = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "course ID")) return;
    if (req.user.role === "hod" && !(await departments.hasDepartment(req.user, req.params.id))) return res.status(403).json({ success: false, message: "Department is outside your HOD assignment" });
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course deactivated successfully",
    });
  } catch (error) {
    console.error("Delete course error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


module.exports = {
  createCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
};
