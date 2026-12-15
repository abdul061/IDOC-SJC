const StudentProfile = require("../models/StudentProfile");
const Class = require("../models/Class");
const Course = require("../models/Course");
const User = require("../models/User");
const ProfileChangeRequest = require("../models/ProfileChangeRequest");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  validateRollNumberFormat,
  createAuditEntry,
  resolveUserSessionState,
} = require("../services/onboarding.service");

const idOf = (req) => String(req.user?.id || req.user?._id);

// GET /api/student/profile
const getStudentProfile = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ success: false, message: "Student account required" });
    }

    const studentId = idOf(req);
    const [user, profile, changeRequests] = await Promise.all([
      User.findById(studentId).select("-password -refreshToken").lean(),
      StudentProfile.findOne({ student: studentId })
        .populate("course", "name code durationYears")
        .populate("department", "name code")
        .populate({
          path: "class",
          select: "name code course year semester section academicYear",
          populate: { path: "course", select: "name code" },
        })
        .lean(),
      ProfileChangeRequest.find({ user: studentId })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: user ? await resolveUserSessionState(user) : null,
      profile,
      changeRequests,
    });
  } catch (error) {
    console.error("Get student profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get student profile",
    });
  }
};

// PUT /api/student/profile (blocked for onboarded students: all post-onboarding changes require admin approval)
const updateStudentPersonalProfile = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ success: false, message: "Student account required" });
    }

    const forbiddenKeys = [
      "role",
      "userId",
      "student",
      "rollNumber",
      "class",
      "classId",
      "course",
      "courseId",
      "department",
      "academicYear",
      "enrollmentStatus",
      "onboardingStatus",
      "profileCompleted",
    ];
    for (const key of forbiddenKeys) {
      if (req.body[key] !== undefined) {
        return res.status(403).json({
          success: false,
          message: `Cannot directly modify '${key}'. Use an academic change request for approval.`,
        });
      }
    }

    const studentId = idOf(req);
    const existingProfile = await StudentProfile.findOne({ student: studentId }).lean();
    if (existingProfile && existingProfile.rollNumber && existingProfile.class && existingProfile.enrollmentStatus === "APPROVED") {
      return res.status(403).json({
        success: false,
        message: "All post-onboarding student profile changes require administrator approval. Please submit a change request.",
      });
    }

    const { name, phone, profileImage } = req.body;
    const updates = {};

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (cleanName.length < 2) {
        return res.status(400).json({ success: false, message: "Name must be at least 2 characters" });
      }
      updates.name = cleanName;
    }
    if (phone !== undefined) {
      updates.phone = String(phone).trim().slice(0, 30);
    }
    if (profileImage !== undefined) {
      updates.profileImage = String(profileImage).trim().slice(0, 500);
    }

    const user = await User.findByIdAndUpdate(
      studentId,
      { $set: updates },
      { new: true }
    )
      .select("-password -refreshToken")
      .lean();

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      message: "Personal details updated",
      user: sessionUser,
    });
  } catch (error) {
    console.error("Update student profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to update student profile" });
  }
};

// POST /api/student/profile/change-request
const requestStudentAcademicChange = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ success: false, message: "Student account required" });
    }

    const studentId = idOf(req);
    const {
      requestType,
      rollNumber,
      courseId,
      classId,
      academicYear,
      section,
      name,
      phone,
      profileImage,
      reason = "",
    } = req.body;

    const allowedTypes = [
      "CLASS_CHANGE",
      "COURSE_CHANGE",
      "ACADEMIC_YEAR_CORRECTION",
      "ROLL_NUMBER_CHANGE",
      "SECTION_CHANGE",
      "PERSONAL_INFO_CHANGE",
    ];
    if (!allowedTypes.includes(requestType)) {
      return res.status(400).json({
        success: false,
        message:
          "Valid requestType (CLASS_CHANGE, COURSE_CHANGE, ACADEMIC_YEAR_CORRECTION, ROLL_NUMBER_CHANGE, SECTION_CHANGE, PERSONAL_INFO_CHANGE) is required",
      });
    }

    const [userDoc, profile] = await Promise.all([
      User.findById(studentId).select("name email phone profileImage").lean(),
      StudentProfile.findOne({ student: studentId })
        .populate("course", "name code")
        .populate("class", "name academicYear course section")
        .lean(),
    ]);

    if (!profile || !userDoc) {
      return res.status(404).json({
        success: false,
        message: "Complete onboarding before submitting a change request",
      });
    }

    const pendingExisting = await ProfileChangeRequest.findOne({
      user: studentId,
      status: "PENDING",
    }).lean();

    if (pendingExisting) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending change request awaiting review",
      });
    }

    const requestedChanges = {};

    if (requestType === "PERSONAL_INFO_CHANGE") {
      if (name !== undefined) {
        const cleanName = String(name).trim();
        if (cleanName.length < 2) {
          return res.status(400).json({ success: false, message: "Full name must be at least 2 characters" });
        }
        requestedChanges.name = cleanName;
      }
      if (phone !== undefined) {
        requestedChanges.phone = String(phone).trim().slice(0, 30);
      }
      if (profileImage !== undefined) {
        requestedChanges.profileImage = String(profileImage).trim().slice(0, 500);
      }
      if (
        requestedChanges.name === undefined &&
        requestedChanges.phone === undefined &&
        requestedChanges.profileImage === undefined
      ) {
        return res.status(400).json({
          success: false,
          message: "Provide at least one updated personal detail (name, phone, or profile image)",
        });
      }
    } else if (requestType === "ROLL_NUMBER_CHANGE") {
      const rollCheck = validateRollNumberFormat(rollNumber);
      if (!rollCheck.valid) {
        return res.status(400).json({ success: false, message: rollCheck.message });
      }
      const duplicate = await StudentProfile.findOne({
        rollNumber: rollCheck.normalized,
        student: { $ne: studentId },
      })
        .select("_id")
        .lean();
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This roll number is already assigned to another student account",
        });
      }
      requestedChanges.rollNumber = rollCheck.normalized;
    } else if (requestType === "SECTION_CHANGE") {
      const cleanSection = String(section || "").trim().toUpperCase().slice(0, 20);
      if (!cleanSection) {
        return res.status(400).json({ success: false, message: "Target section is required" });
      }
      requestedChanges.section = cleanSection;
    } else {
      const targetCourseId = courseId || profile.course?._id || profile.class?.course;
      if (targetCourseId && !ensureValidObjectId(targetCourseId, res, "course ID")) return;
      if (classId && !ensureValidObjectId(classId, res, "class ID")) return;

      let targetCourse = null;
      if (targetCourseId) {
        targetCourse = await Course.findOne({ _id: targetCourseId, isActive: true }).select("_id name code").lean();
        if (!targetCourse) {
          return res.status(404).json({ success: false, message: "Target course not found" });
        }
      }

      let targetClass = null;
      if (classId) {
        targetClass = await Class.findOne({ _id: classId, isActive: true })
          .select("_id name course academicYear year semester section")
          .lean();
        if (!targetClass) {
          return res.status(404).json({ success: false, message: "Target class not found" });
        }
        if (targetCourse && String(targetClass.course) !== String(targetCourse._id)) {
          return res.status(400).json({
            success: false,
            message: "Selected class does not belong to the selected course",
          });
        }
      } else if (requestType === "CLASS_CHANGE") {
        return res.status(400).json({ success: false, message: "Target classId is required for class change" });
      }

      const targetAcademicYear = String(
        academicYear || targetClass?.academicYear || profile.academicYear || ""
      ).trim();

      if (targetClass && targetClass.academicYear && targetAcademicYear && targetClass.academicYear !== targetAcademicYear) {
        return res.status(400).json({
          success: false,
          message: "Academic year does not match the selected class",
        });
      }

      requestedChanges.courseId = targetCourse ? String(targetCourse._id) : null;
      requestedChanges.courseName = targetCourse?.name || "";
      requestedChanges.classId = targetClass ? String(targetClass._id) : null;
      requestedChanges.className = targetClass?.name || "";
      requestedChanges.academicYear = targetAcademicYear;
      if (section !== undefined) {
        requestedChanges.section = String(section || "").trim().toUpperCase().slice(0, 20) || null;
      }
    }

    const changeRequest = await ProfileChangeRequest.create({
      user: studentId,
      role: "student",
      requestType,
      currentSnapshot: {
        name: userDoc.name || "",
        phone: userDoc.phone || "",
        profileImage: userDoc.profileImage || "",
        rollNumber: profile.rollNumber || "",
        courseId: profile.course?._id ? String(profile.course._id) : null,
        courseName: profile.course?.name || "",
        classId: profile.class?._id ? String(profile.class._id) : null,
        className: profile.class?.name || "",
        academicYear: profile.academicYear || "",
        section: profile.section || profile.class?.section || "",
      },
      requestedChanges,
      reason: String(reason || "").trim().slice(0, 500),
      status: "PENDING",
    });

    await createAuditEntry({
      actor: studentId,
      action: "STUDENT_CHANGE_REQUEST_CREATED",
      entityType: "ProfileChangeRequest",
      entityId: changeRequest._id,
      metadata: { requestType },
    });

    return res.status(201).json({
      success: true,
      message: "Change request submitted. Your current active profile remains unchanged until approved.",
      changeRequest,
    });
  } catch (error) {
    console.error("Student change request error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit change request" });
  }
};

// POST /api/student/profile (legacy compatibility endpoint - still enforces class validity & never self-approves)
const createStudentProfile = async (req, res) => {
  try {
    const studentId = idOf(req);
    const { class: classId, year, semester } = req.body;

    if (!classId || !year || !semester) {
      return res.status(400).json({
        success: false,
        message: "Class, year and semester are required",
      });
    }
    if (!ensureValidObjectId(classId, res, "class ID")) return;

    const existingProfile = await StudentProfile.findOne({ student: studentId });
    if (existingProfile) {
      return res.status(409).json({
        success: false,
        message: "Student profile already exists",
      });
    }

    const classExists = await Class.findById(classId).lean();
    if (!classExists) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    const profile = await StudentProfile.create({
      student: studentId,
      class: classId,
      course: classExists.course || null,
      department: classExists.course || null,
      academicYear: classExists.academicYear || "",
      year,
      semester,
      enrollmentStatus: "INCOMPLETE",
    });

    const populatedProfile = await profile.populate("class", "name code");

    return res.status(201).json({
      success: true,
      message: "Student profile created; complete onboarding with your roll number for verification",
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
    const classes = await Class.find({ isActive: true }).sort({ name: 1 }).lean();
    return res.status(200).json({ success: true, classes });
  } catch (error) {
    console.error("Get available classes error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to get classes",
    });
  }
};

module.exports = {
  getStudentProfile,
  createStudentProfile,
  updateStudentPersonalProfile,
  requestStudentAcademicChange,
  getAvailableClasses,
};
