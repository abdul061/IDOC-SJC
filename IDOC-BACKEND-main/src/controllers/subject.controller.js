const { ensureValidObjectId } = require("../utils/validateObjectId");
const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Syllabus = require("../models/Syllabus");
const StudentProfile = require("../models/StudentProfile");
const Class = require("../models/Class");
const departments = require("../services/departmentAccess.service");
const subjectPermission = require("../services/subjectPermission.service");

const CLASS_POPULATE = {
  path: "class",
  select: "name year semester academicYear course",
  populate: {
    path: "course",
    select: "name code",
  },
};

const getStudentSubjectDetails = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { subjectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject ID",
      });
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      isActive: true,
    })
      .populate(CLASS_POPULATE)
      .lean();

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    if (req.user.role === "student") {
      const { profile, classIds } =
        await subjectPermission.getStudentAccessibleClassIds(userId);

      if (!profile) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found",
        });
      }

      const subjectClassId = subject.class?._id || subject.class;
      const hasAccess = classIds.some(
        (id) => String(id) === String(subjectClassId)
      );

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: "This subject does not belong to your class or course",
        });
      }
    } else if (!(await subjectPermission.canManageSubject(req.user, subjectId))) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this subject",
      });
    }

    // Get approved syllabus
    const syllabus = await Syllabus.findOne({
      subject: subjectId,
      status: "approved",
    }).lean();

    return res.status(200).json({
      success: true,
      subject,
      syllabus,
    });

  } catch (error) {
    console.error(
      "Get student subject details error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to load subject details",
    });
  }
};


const createSubject = async (req, res) => {
  try {
    const {
      name,
      code,
      class: classId,
      year,
      semester,
    } = req.body;

    if (!name || !code || !classId || !year || !semester) {
      return res.status(400).json({
        success: false,
        message:
          "Name, code, class, year and semester are required",
      });
    }
    if (req.user.role === "hod" && !(await departments.classIsInDepartment(req.user, classId))) return res.status(403).json({ success: false, message: "Class is outside your HOD assignment" });

    const existingSubject = await Subject.findOne({
      code: code.toUpperCase(),
      class: classId,
      year,
      semester,
    });

    if (existingSubject) {
      return res.status(409).json({
        success: false,
        message: "Subject already exists for this class and semester",
      });
    }

    const subject = await Subject.create({
      name,
      code,
      class: classId,
      year,
      semester,
    });

    return res.status(201).json({
      success: true,
      message: "Subject created successfully",
      subject,
    });
  } catch (error) {
    console.error("Create subject error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getSubjects = async (req, res) => {
  try {
    const {
      classId,
      year,
      semester,
      includeOld,
    } = req.query;

    const filter = {};

    if (classId) {
      filter.class = classId;
    }
    if (req.user.role === "student") {
      const { profile, classIds } =
        await subjectPermission.getStudentAccessibleClassIds(req.user.id || req.user._id);

      if (!profile || classIds.length === 0) {
        return res.status(200).json({
          success: true,
          subjects: [],
        });
      }

      if (classId && !classIds.some((id) => String(id) === String(classId))) {
        return res.status(403).json({
          success: false,
          message: "Class is outside your course",
        });
      }

      if (!classId) {
        filter.class = { $in: classIds };
      }
    } else if (req.user.role === "hod") {
      const allowed = await departments.departmentsFor(req.user);
      const allowedClasses = await Class.find({ course: { $in: allowed } }).distinct("_id");
      if (classId && !allowedClasses.some(id => String(id) === String(classId))) return res.status(403).json({ success: false, message: "Class is outside your HOD assignment" });
      filter.class = { $in: allowedClasses };
    }

    if (year) {
      filter.year = Number(year);
    }

    if (semester) {
      filter.semester = Number(semester);
    }

    // By default only active subjects are returned.
    // ?includeOld=true returns both active and old subjects.
    if (includeOld !== "true") {
      filter.isActive = true;
    }

    const subjects = await Subject.find(filter)
      .populate(CLASS_POPULATE)
      .sort({
        year: 1,
        semester: 1,
        name: 1,
      });

    return res.status(200).json({
      success: true,
      subjects,
    });
  } catch (error) {
    console.error("Get subjects error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getSubjectById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "subject ID")) return;
    const subject = await Subject.findById(req.params.id).populate(
      CLASS_POPULATE
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }
    if (req.user.role === "hod" && !(await departments.classIsInDepartment(req.user, subject.class))) return res.status(403).json({ success: false, message: "Subject is outside your HOD assignment" });
    if (req.user.role === "student" && !(await subjectPermission.canViewSubject(req.user, subject._id))) return res.status(403).json({ success: false, message: "Subject is outside your class or course" });
    if (req.user.role === "staff" && !(await subjectPermission.canManageSubject(req.user, subject._id))) return res.status(403).json({ success: false, message: "Subject is not assigned to you" });

    return res.status(200).json({
      success: true,
      subject,
    });
  } catch (error) {
    console.error("Get subject error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const updateSubject = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "subject ID")) return;
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: "Subject not found" });
    if (req.user.role === "hod" && (!(await departments.classIsInDepartment(req.user, subject.class)) || (req.body.class && !(await departments.classIsInDepartment(req.user, req.body.class))))) return res.status(403).json({ success: false, message: "Subject is outside your HOD assignment" });
    Object.assign(subject, req.body);
    await subject.save();
    await subject.populate("class", "name year semester academicYear");

    return res.status(200).json({
      success: true,
      message: "Subject updated successfully",
      subject,
    });
  } catch (error) {
    console.error("Update subject error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const deleteSubject = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "subject ID")) return;
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }
    if (req.user.role === "hod" && !(await departments.classIsInDepartment(req.user, subject.class))) return res.status(403).json({ success: false, message: "Subject is outside your HOD assignment" });
    subject.isActive = false; await subject.save();

    return res.status(200).json({
      success: true,
      message: "Subject marked as old successfully",
    });
  } catch (error) {
    console.error("Delete subject error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


module.exports = {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  getStudentSubjectDetails
};
