const Course = require("../models/Course");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const FacultyProfile = require("../models/FacultyProfile");
const HodProfile = require("../models/HodProfile");
const EnrollmentRecord = require("../models/EnrollmentRecord");
const StaffDepartment = require("../models/StaffDepartment");
const HODDepartment = require("../models/HODDepartment");
const SubjectAssignment = require("../models/subjectAssignment.model");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  validateRollNumberFormat,
  validateEmployeeIdFormat,
  createAuditEntry,
  resolveUserSessionState,
  syncUserOnboardingFields,
} = require("../services/onboarding.service");

const idOf = (req) => String(req.user?.id || req.user?._id);

/* =========================================================
   STUDENT ONBOARDING
========================================================= */

exports.getStudentOptions = async (req, res) => {
  try {
    if (!["student", "admin"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Student access required" });
    }

    const [courses, classes] = await Promise.all([
      Course.find({ isActive: true }).select("_id name code description durationYears").sort({ name: 1 }).lean(),
      Class.find({ isActive: true })
        .select("_id name course year semester section academicYear")
        .populate("course", "_id name code")
        .sort({ academicYear: -1, year: 1, semester: 1, name: 1 })
        .lean(),
    ]);

    return res.json({
      success: true,
      courses,
      classes,
    });
  } catch (error) {
    console.error("Get student onboarding options error:", error);
    return res.status(500).json({ success: false, message: "Failed to load onboarding options" });
  }
};

exports.completeStudentOnboarding = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ success: false, message: "Only student accounts can complete student onboarding" });
    }

    const userId = idOf(req);
    const { name, phone, profileImage, rollNumber, courseId, academicYear, classId } = req.body;

    const existing = await StudentProfile.findOne({ student: userId }).lean();
    if (
      existing &&
      existing.rollNumber &&
      existing.class &&
      existing.enrollmentStatus === "APPROVED"
    ) {
      return res.status(409).json({
        success: false,
        message: "Initial onboarding is already complete. Submit a profile change request for admin approval.",
      });
    }

    const rollCheck = validateRollNumberFormat(rollNumber);
    if (!rollCheck.valid) {
      return res.status(400).json({ success: false, message: rollCheck.message });
    }

    if (!courseId || !classId) {
      return res.status(400).json({
        success: false,
        message: "Course and class selection are required",
      });
    }

    if (!ensureValidObjectId(courseId, res, "course ID")) return;
    if (!ensureValidObjectId(classId, res, "class ID")) return;

    const duplicateRoll = await StudentProfile.findOne({
      rollNumber: rollCheck.normalized,
      student: { $ne: userId },
    })
      .select("_id")
      .lean();

    if (duplicateRoll) {
      return res.status(409).json({
        success: false,
        message: "This roll number is already assigned to another student account",
      });
    }

    const [course, klass] = await Promise.all([
      Course.findOne({ _id: courseId, isActive: true }).lean(),
      Class.findOne({ _id: classId, isActive: true }).lean(),
    ]);

    if (!course) {
      return res.status(404).json({ success: false, message: "Selected course not found or inactive" });
    }
    if (!klass) {
      return res.status(404).json({ success: false, message: "Selected class not found or inactive" });
    }

    if (String(klass.course) !== String(course._id)) {
      return res.status(400).json({
        success: false,
        message: "Selected class does not belong to the chosen course",
      });
    }

    const cleanYear = String(academicYear || klass.academicYear || "").trim();
    if (!cleanYear) {
      return res.status(400).json({ success: false, message: "Academic year is required" });
    }
    if (klass.academicYear && cleanYear !== klass.academicYear) {
      return res.status(400).json({
        success: false,
        message: "Selected academic year does not match the chosen class",
      });
    }

    // Check optional authoritative institutional enrollment registry if present
    const enrollmentRecord = await EnrollmentRecord.findOne({
      rollNumber: rollCheck.normalized,
      isActive: true,
    }).lean();

    if (enrollmentRecord) {
      const matchesCourse = String(enrollmentRecord.course) === String(course._id);
      const matchesClass = String(enrollmentRecord.class) === String(klass._id);
      const matchesYear = !enrollmentRecord.academicYear || enrollmentRecord.academicYear === cleanYear;

      if (!matchesCourse || !matchesClass || !matchesYear) {
        return res.status(400).json({
          success: false,
          message:
            "Submitted course, academic year, or class does not match institutional admission records for this roll number",
        });
      }
    }

    // First-time student onboarding activates immediately without requiring admin approval
    const enrollmentStatus = "APPROVED";
    const profileCompleted = true;
    const verifiedAt = new Date();

    const userUpdates = {
      onboardingStatus: enrollmentStatus,
      profileCompleted,
      rejectionReason: "",
    };
    if (name !== undefined && String(name).trim().length >= 2) {
      userUpdates.name = String(name).trim();
    }
    if (phone !== undefined) {
      userUpdates.phone = String(phone).trim().slice(0, 30);
    }
    if (profileImage !== undefined) {
      userUpdates.profileImage = String(profileImage).trim().slice(0, 500);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: userUpdates },
      { new: true }
    ).select("-password -refreshToken");

    const admissionYearMatch = cleanYear.match(/^(\d{4})/);
    const admissionYear = admissionYearMatch ? Number(admissionYearMatch[1]) : klass.year;

    const profile = await StudentProfile.findOneAndUpdate(
      { student: userId },
      {
        $set: {
          student: userId,
          rollNumber: rollCheck.normalized,
          course: course._id,
          department: course._id,
          class: klass._id,
          section: enrollmentRecord?.section || klass.section || null,
          academicYear: cleanYear,
          admissionYear,
          year: enrollmentRecord?.year || klass.year || 1,
          semester: enrollmentRecord?.semester || klass.semester || 1,
          enrollmentStatus,
          verifiedBy: null,
          verifiedAt,
          rejectionReason: "",
        },
      },
      { upsert: true, new: true }
    );

    await createAuditEntry({
      actor: userId,
      action: "STUDENT_ONBOARDING_COMPLETED",
      entityType: "StudentProfile",
      entityId: profile._id,
      metadata: {
        rollNumber: rollCheck.normalized,
        courseId: String(course._id),
        classId: String(klass._id),
        academicYear: cleanYear,
        enrollmentStatus,
      },
    });

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      enrollmentStatus,
      message: "Academic profile saved and activated",
      user: sessionUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This roll number is already assigned to another student account",
      });
    }
    console.error("Complete student onboarding error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit student onboarding" });
  }
};

/* =========================================================
   FACULTY ONBOARDING
========================================================= */

exports.getFacultyOptions = async (req, res) => {
  try {
    if (!["staff", "admin"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Faculty access required" });
    }

    const [departments, classes, subjects] = await Promise.all([
      Course.find({ isActive: true }).select("_id name code description").sort({ name: 1 }).lean(),
      Class.find({ isActive: true }).select("_id name course year semester section academicYear").sort({ name: 1 }).lean(),
      Subject.find({ isActive: true })
        .select("_id name code class year semester")
        .populate("class", "_id name course academicYear")
        .sort({ name: 1 })
        .lean(),
    ]);

    return res.json({
      success: true,
      departments,
      classes,
      subjects,
    });
  } catch (error) {
    console.error("Get faculty onboarding options error:", error);
    return res.status(500).json({ success: false, message: "Failed to load faculty options" });
  }
};

exports.completeFacultyOnboarding = async (req, res) => {
  try {
    if (req.user.role !== "staff") {
      return res.status(403).json({ success: false, message: "Only faculty accounts can complete faculty onboarding" });
    }

    const userId = idOf(req);
    const {
      name,
      phone,
      profileImage,
      employeeId,
      departmentId,
      designation,
      requestedSubjectIds = [],
      requestedClassIds = [],
    } = req.body;

    const existing = await FacultyProfile.findOne({ faculty: userId }).lean();
    if (existing && existing.facultyStatus === "APPROVED" && existing.department) {
      return res.status(409).json({
        success: false,
        message: "Your faculty profile is already approved. Submit a change request for assignment updates.",
      });
    }

    const empCheck = validateEmployeeIdFormat(employeeId);
    if (!empCheck.valid) {
      return res.status(400).json({ success: false, message: empCheck.message });
    }

    if (!departmentId || !String(designation || "").trim()) {
      return res.status(400).json({
        success: false,
        message: "Employee ID, department, and designation are required",
      });
    }

    if (!ensureValidObjectId(departmentId, res, "department ID")) return;

    const [dupFaculty, dupHod, department] = await Promise.all([
      FacultyProfile.findOne({ employeeId: empCheck.normalized, faculty: { $ne: userId } }).select("_id").lean(),
      HodProfile.findOne({ employeeId: empCheck.normalized, hod: { $ne: userId } }).select("_id").lean(),
      Course.findOne({ _id: departmentId, isActive: true }).lean(),
    ]);

    if (dupFaculty || dupHod) {
      return res.status(409).json({
        success: false,
        message: "This employee ID is already registered to another account",
      });
    }

    if (!department) {
      return res.status(404).json({ success: false, message: "Selected department not found or inactive" });
    }

    const validClassIds = [];
    if (Array.isArray(requestedClassIds) && requestedClassIds.length > 0) {
      const classes = await Class.find({
        _id: { $in: requestedClassIds },
        course: department._id,
        isActive: true,
      })
        .select("_id")
        .lean();
      for (const c of classes) validClassIds.push(c._id);
    }

    const validSubjectIds = [];
    if (Array.isArray(requestedSubjectIds) && requestedSubjectIds.length > 0) {
      const deptClassIds = await Class.find({ course: department._id }).distinct("_id");
      const subjects = await Subject.find({
        _id: { $in: requestedSubjectIds },
        class: { $in: deptClassIds },
        isActive: true,
      })
        .select("_id")
        .lean();
      for (const s of subjects) validSubjectIds.push(s._id);
    }

    // Only auto-approve if admin ALREADY authorized both department and subject assignments
    const [hasStaffDept, hasSubjAssign] = await Promise.all([
      StaffDepartment.exists({ staff: userId, department: department._id }),
      SubjectAssignment.exists({ staff: userId, isActive: true }),
    ]);

    const facultyStatus = hasStaffDept && hasSubjAssign ? "APPROVED" : "PENDING_APPROVAL";
    const profileCompleted = facultyStatus === "APPROVED";

    const userUpdates = {
      onboardingStatus: facultyStatus,
      profileCompleted,
      rejectionReason: "",
    };
    if (name !== undefined && String(name).trim().length >= 2) {
      userUpdates.name = String(name).trim();
    }
    if (phone !== undefined) {
      userUpdates.phone = String(phone).trim().slice(0, 30);
    }
    if (profileImage !== undefined) {
      userUpdates.profileImage = String(profileImage).trim().slice(0, 500);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: userUpdates },
      { new: true }
    ).select("-password -refreshToken");

    const profile = await FacultyProfile.findOneAndUpdate(
      { faculty: userId },
      {
        $set: {
          faculty: userId,
          employeeId: empCheck.normalized,
          department: department._id,
          designation: String(designation).trim(),
          requestedSubjects: validSubjectIds,
          requestedClasses: validClassIds,
          facultyStatus,
          verifiedBy: null,
          verifiedAt: facultyStatus === "APPROVED" ? new Date() : null,
          rejectionReason: "",
        },
      },
      { upsert: true, new: true }
    );

    await createAuditEntry({
      actor: userId,
      action: "FACULTY_ONBOARDING_SUBMITTED",
      entityType: "FacultyProfile",
      entityId: profile._id,
      metadata: {
        employeeId: empCheck.normalized,
        departmentId: String(department._id),
        facultyStatus,
      },
    });

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      facultyStatus,
      message:
        facultyStatus === "APPROVED"
          ? "Faculty profile verified"
          : "Your faculty profile has been submitted and is awaiting administrator approval",
      user: sessionUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This employee ID is already assigned to another faculty account",
      });
    }
    console.error("Complete faculty onboarding error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit faculty onboarding" });
  }
};

/* =========================================================
   HOD ONBOARDING
========================================================= */

exports.getHodOptions = async (req, res) => {
  try {
    if (!["hod", "admin"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "HOD access required" });
    }

    const departments = await Course.find({ isActive: true })
      .select("_id name code description")
      .sort({ name: 1 })
      .lean();

    return res.json({ success: true, departments });
  } catch (error) {
    console.error("Get HOD onboarding options error:", error);
    return res.status(500).json({ success: false, message: "Failed to load department options" });
  }
};

exports.completeHodOnboarding = async (req, res) => {
  try {
    if (req.user.role !== "hod") {
      return res.status(403).json({ success: false, message: "Only HOD accounts can complete HOD onboarding" });
    }

    const userId = idOf(req);
    const { name, phone, profileImage, employeeId, departmentId, designation } = req.body;

    const existing = await HodProfile.findOne({ hod: userId }).lean();
    if (existing && existing.departmentAssignmentStatus === "APPROVED" && existing.department) {
      return res.status(409).json({
        success: false,
        message: "Your HOD department assignment is already verified. Request an administrative change instead.",
      });
    }

    const empCheck = validateEmployeeIdFormat(employeeId);
    if (!empCheck.valid) {
      return res.status(400).json({ success: false, message: empCheck.message });
    }

    if (!departmentId) {
      return res.status(400).json({ success: false, message: "Department selection is required" });
    }
    if (!ensureValidObjectId(departmentId, res, "department ID")) return;

    const [dupHod, dupFaculty, department] = await Promise.all([
      HodProfile.findOne({ employeeId: empCheck.normalized, hod: { $ne: userId } }).select("_id").lean(),
      FacultyProfile.findOne({ employeeId: empCheck.normalized, faculty: { $ne: userId } }).select("_id").lean(),
      Course.findOne({ _id: departmentId, isActive: true }).lean(),
    ]);

    if (dupHod || dupFaculty) {
      return res.status(409).json({
        success: false,
        message: "This employee ID is already registered to another account",
      });
    }

    if (!department) {
      return res.status(404).json({ success: false, message: "Selected department not found or inactive" });
    }

    // HOD cannot self-assign an unauthorized department; auto-approve only if admin pre-assigned HODDepartment
    const preAssigned = await HODDepartment.exists({
      hod: userId,
      department: department._id,
    });

    const departmentAssignmentStatus = preAssigned ? "APPROVED" : "PENDING_APPROVAL";
    const profileCompleted = Boolean(preAssigned);

    const userUpdates = {
      onboardingStatus: departmentAssignmentStatus,
      profileCompleted,
      rejectionReason: "",
    };
    if (name !== undefined && String(name).trim().length >= 2) {
      userUpdates.name = String(name).trim();
    }
    if (phone !== undefined) {
      userUpdates.phone = String(phone).trim().slice(0, 30);
    }
    if (profileImage !== undefined) {
      userUpdates.profileImage = String(profileImage).trim().slice(0, 500);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: userUpdates },
      { new: true }
    ).select("-password -refreshToken");

    const profile = await HodProfile.findOneAndUpdate(
      { hod: userId },
      {
        $set: {
          hod: userId,
          employeeId: empCheck.normalized,
          department: department._id,
          designation: String(designation || "Head of Department").trim(),
          departmentAssignmentStatus,
          verifiedBy: null,
          verifiedAt: preAssigned ? new Date() : null,
          rejectionReason: "",
        },
      },
      { upsert: true, new: true }
    );

    await createAuditEntry({
      actor: userId,
      action: "HOD_ONBOARDING_SUBMITTED",
      entityType: "HodProfile",
      entityId: profile._id,
      metadata: {
        employeeId: empCheck.normalized,
        departmentId: String(department._id),
        departmentAssignmentStatus,
      },
    });

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      departmentAssignmentStatus,
      message: preAssigned
        ? "HOD department assignment verified"
        : "Your HOD profile has been submitted and is awaiting administrator approval",
      user: sessionUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This employee ID is already registered to another account",
      });
    }
    console.error("Complete HOD onboarding error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit HOD onboarding" });
  }
};

exports.syncUserOnboardingFields = syncUserOnboardingFields;
