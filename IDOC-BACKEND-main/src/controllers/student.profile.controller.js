const StudentProfile = require("../models/StudentProfile");
const Class = require("../models/Class");


// GET /api/student/profile
const getStudentProfile = async (req, res) => {
  try {
    const studentId = req.user.id;
    console.log("REQ.USER:", req.user);
    console.log("REQ.USER.ID:", req.user.id);

    const profile = await StudentProfile.findOne({
      student: studentId,
    }).populate("class", "name code");
        console.log("PROFILE:", profile);
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    console.error("Get student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get student profile",
    });
  }
};


// POST /api/student/profile
const createStudentProfile = async (req, res) => {
  try {
    const studentId = req.user.id;

    const {
      class: classId,
      year,
      semester,
    } = req.body;

    if (!classId || !year || !semester) {
      return res.status(400).json({
        success: false,
        message: "Class, year and semester are required",
      });
    }

    const existingProfile = await StudentProfile.findOne({
      student: studentId,
    });

    if (existingProfile) {
      return res.status(409).json({
        success: false,
        message: "Student profile already exists",
      });
    }

    const classExists = await Class.findById(classId);

    if (!classExists) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    const profile = await StudentProfile.create({
      student: studentId,
      class: classId,
      year,
      semester,
    });

    const populatedProfile = await profile.populate(
      "class",
      "name code"
    );

    return res.status(201).json({
      success: true,
      message: "Student profile created successfully",
      profile: populatedProfile,
    });
  } catch (error) {
    console.error("Create student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create student profile",
    });
  }
};
const getAvailableClasses = async (req, res) => {
  try {
    const classes = await Class.find({})
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      classes,
    });
  } catch (error) {
    console.error(
      "Get available classes error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to get classes",
    });
  }
};


module.exports = {
  getStudentProfile,
  createStudentProfile,
  getAvailableClasses
};