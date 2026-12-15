const crypto = require("crypto");
const User = require("../models/User");
const Course = require("../models/Course");
const Class = require("../models/Class");
const Subject = require("../models/Subject");
const StudentProfile = require("../models/StudentProfile");
const FacultyProfile = require("../models/FacultyProfile");
const HodProfile = require("../models/HodProfile");
const StaffDepartment = require("../models/StaffDepartment");
const HODDepartment = require("../models/HODDepartment");
const SubjectAssignment = require("../models/subjectAssignment.model");
const ProfileChangeRequest = require("../models/ProfileChangeRequest");
const EnrollmentRecord = require("../models/EnrollmentRecord");
const Notification = require("../models/Notification");
const AuditLog = require("../models/AuditLog");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  validateRollNumberFormat,
  validateEmployeeIdFormat,
  createAuditEntry,
  resolveUserSessionState,
  syncUserOnboardingFields,
} = require("../services/onboarding.service");

const adminIdOf = (req) => String(req.user?.id || req.user?._id);

async function syncFacultySubjectAssignments(facultyUserId, subjectIds = []) {
  if (!Array.isArray(subjectIds)) return;
  const targetIds = Array.from(new Set(subjectIds.map(String).filter(Boolean)));
  await SubjectAssignment.updateMany(
    { staff: facultyUserId, subject: { $nin: targetIds }, isActive: true },
    { $set: { isActive: false } }
  );
  for (const subjectId of targetIds) {
    await SubjectAssignment.updateOne(
      { subject: subjectId, staff: facultyUserId },
      { $set: { isActive: true } },
      { upsert: true }
    );
  }
}

exports.getReferenceOptions = async (_req, res) => {
  try {
    const [courses, classes, subjects] = await Promise.all([
      Course.find({ isActive: true }).select("_id name code durationYears").sort({ name: 1 }).lean(),
      Class.find({ isActive: true })
        .select("_id name course year semester section academicYear")
        .populate("course", "_id name code")
        .sort({ academicYear: -1, name: 1 })
        .lean(),
      Subject.find({ isActive: true })
        .select("_id name code class year semester")
        .populate("class", "_id name course academicYear")
        .sort({ name: 1 })
        .lean(),
    ]);
    return res.json({ success: true, courses, classes, subjects });
  } catch (error) {
    console.error("Get admin reference options error:", error);
    return res.status(500).json({ success: false, message: "Failed to load reference data" });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const { role, onboardingStatus, search = "", page = 1, limit = 25 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

    const filter = {};
    if (role && ["student", "staff", "hod", "admin"].includes(String(role))) {
      filter.role = String(role);
    }

    const q = String(search || "").trim();
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const [matchingStudentIds, matchingFacultyIds, matchingHodIds] = await Promise.all([
        StudentProfile.find({ rollNumber: regex }).distinct("student"),
        FacultyProfile.find({ employeeId: regex }).distinct("faculty"),
        HodProfile.find({ employeeId: regex }).distinct("hod"),
      ]);
      const matchedProfileUserIds = [
        ...matchingStudentIds,
        ...matchingFacultyIds,
        ...matchingHodIds,
      ];
      filter.$or = [
        { name: regex },
        { email: regex },
        ...(matchedProfileUserIds.length ? [{ _id: { $in: matchedProfileUserIds } }] : []),
      ];
    }

    const allMatched = await User.find(filter)
      .select("-password -refreshToken")
      .sort({ createdAt: -1 })
      .lean();

    const hydrated = await Promise.all(allMatched.map((u) => resolveUserSessionState(u)));

    const filtered = onboardingStatus
      ? hydrated.filter((u) => u && u.onboardingStatus === String(onboardingStatus))
      : hydrated.filter(Boolean);

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const start = (pageNum - 1) * limitNum;
    const users = filtered.slice(start, start + limitNum);

    return res.json({
      success: true,
      users,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Admin list users error:", error);
    return res.status(500).json({ success: false, message: "Failed to load users" });
  }
};

exports.listPendingApprovals = async (_req, res) => {
  try {
    const [
      pendingStudentProfiles,
      pendingFacultyProfiles,
      pendingHodProfiles,
      pendingChangeRequests,
    ] = await Promise.all([
      StudentProfile.find({ enrollmentStatus: "PENDING_APPROVAL" })
        .populate("student", "_id name email phone onboardingStatus createdAt")
        .populate("course", "_id name code")
        .populate("class", "_id name section academicYear year semester")
        .sort({ updatedAt: -1 })
        .lean(),
      FacultyProfile.find({ facultyStatus: "PENDING_APPROVAL" })
        .populate("faculty", "_id name email phone onboardingStatus createdAt")
        .populate("department", "_id name code")
        .populate("requestedSubjects", "_id name code")
        .populate("requestedClasses", "_id name section academicYear")
        .sort({ updatedAt: -1 })
        .lean(),
      HodProfile.find({ departmentAssignmentStatus: "PENDING_APPROVAL" })
        .populate("hod", "_id name email phone onboardingStatus createdAt")
        .populate("department", "_id name code")
        .sort({ updatedAt: -1 })
        .lean(),
      ProfileChangeRequest.find({ status: "PENDING" })
        .populate("user", "_id name email role")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return res.json({
      success: true,
      pendingStudents: pendingStudentProfiles.filter((p) => p.student),
      pendingFaculty: pendingFacultyProfiles.filter((p) => p.faculty),
      pendingHods: pendingHodProfiles.filter((p) => p.hod),
      pendingChangeRequests: pendingChangeRequests.filter((r) => r.user),
    });
  } catch (error) {
    console.error("List pending approvals error:", error);
    return res.status(500).json({ success: false, message: "Failed to load pending approvals" });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "user ID")) return;

    const user = await User.findById(req.params.id)
      .select("-password -refreshToken")
      .lean();
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const [sessionUser, changeRequests, auditLogs] = await Promise.all([
      resolveUserSessionState(user),
      ProfileChangeRequest.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
      AuditLog.find({
        $or: [{ entityId: user._id }, { actor: user._id }],
      })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("actor", "name email role")
        .lean(),
    ]);

    return res.json({
      success: true,
      user: sessionUser,
      changeRequests,
      auditLogs,
    });
  } catch (error) {
    console.error("Get user details error:", error);
    return res.status(500).json({ success: false, message: "Failed to load user details" });
  }
};

exports.updateAcademicAssignment = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "user ID")) return;
    const adminId = adminIdOf(req);

    const user = await User.findById(req.params.id).select("-password -refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({
        success: false,
        message: "Admin accounts do not have student/faculty academic assignments",
      });
    }

    if (user.role === "student") {
      const {
        rollNumber,
        courseId,
        classId,
        academicYear,
        year,
        semester,
        section,
        enrollmentStatus = "APPROVED",
      } = req.body;

      if (!courseId || !classId) {
        return res.status(400).json({ success: false, message: "courseId and classId are required" });
      }
      if (!ensureValidObjectId(courseId, res, "course ID")) return;
      if (!ensureValidObjectId(classId, res, "class ID")) return;

      const existingProfile = await StudentProfile.findOne({ student: user._id }).lean();
      const targetRoll = rollNumber !== undefined ? rollNumber : existingProfile?.rollNumber;
      const rollCheck = validateRollNumberFormat(targetRoll);
      if (!rollCheck.valid) {
        return res.status(400).json({ success: false, message: rollCheck.message });
      }

      const duplicate = await StudentProfile.findOne({
        rollNumber: rollCheck.normalized,
        student: { $ne: user._id },
      })
        .select("_id")
        .lean();
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This roll number is already assigned to another student",
        });
      }

      const [course, klass] = await Promise.all([
        Course.findOne({ _id: courseId, isActive: true }).lean(),
        Class.findOne({ _id: classId, isActive: true }).lean(),
      ]);
      if (!course || !klass) {
        return res.status(404).json({ success: false, message: "Course or class not found" });
      }
      if (String(klass.course) !== String(course._id)) {
        return res.status(400).json({
          success: false,
          message: "Selected class does not belong to the selected course",
        });
      }

      const cleanYear = String(academicYear || klass.academicYear || "").trim();
      const validStatus = ["INCOMPLETE", "PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(
        enrollmentStatus
      )
        ? enrollmentStatus
        : "APPROVED";

      const profile = await StudentProfile.findOneAndUpdate(
        { student: user._id },
        {
          $set: {
            student: user._id,
            rollNumber: rollCheck.normalized,
            course: course._id,
            department: course._id,
            class: klass._id,
            section: section !== undefined ? (section ? String(section).trim().toUpperCase() : null) : klass.section || null,
            academicYear: cleanYear,
            year: Number(year) || klass.year || 1,
            semester: Number(semester) || klass.semester || 1,
            enrollmentStatus: validStatus,
            verifiedBy: validStatus === "APPROVED" ? adminId : null,
            verifiedAt: validStatus === "APPROVED" ? new Date() : null,
            rejectionReason: "",
          },
        },
        { upsert: true, new: true }
      );

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: validStatus,
        profileCompleted: validStatus === "APPROVED",
      });

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_UPDATED_STUDENT_ASSIGNMENT",
        entityType: "StudentProfile",
        entityId: profile._id,
        metadata: {
          studentId: String(user._id),
          rollNumber: rollCheck.normalized,
          courseId: String(course._id),
          classId: String(klass._id),
          enrollmentStatus: validStatus,
        },
      });
    } else if (user.role === "staff") {
      const {
        employeeId,
        departmentId,
        designation,
        subjectIds,
        facultyStatus = "APPROVED",
      } = req.body;

      if (!departmentId) {
        return res.status(400).json({ success: false, message: "departmentId is required" });
      }
      if (!ensureValidObjectId(departmentId, res, "department ID")) return;

      const existingProfile = await FacultyProfile.findOne({ faculty: user._id }).lean();
      const targetEmp = employeeId !== undefined ? employeeId : existingProfile?.employeeId;
      const empCheck = validateEmployeeIdFormat(targetEmp);
      if (!empCheck.valid) {
        return res.status(400).json({ success: false, message: empCheck.message });
      }

      const [dupFac, dupHod, department] = await Promise.all([
        FacultyProfile.findOne({ employeeId: empCheck.normalized, faculty: { $ne: user._id } }).select("_id").lean(),
        HodProfile.findOne({ employeeId: empCheck.normalized, hod: { $ne: user._id } }).select("_id").lean(),
        Course.findOne({ _id: departmentId, isActive: true }).lean(),
      ]);
      if (dupFac || dupHod) {
        return res.status(409).json({
          success: false,
          message: "This employee ID is already assigned to another account",
        });
      }
      if (!department) {
        return res.status(404).json({ success: false, message: "Department not found" });
      }

      const validStatus = ["INCOMPLETE", "PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(
        facultyStatus
      )
        ? facultyStatus
        : "APPROVED";

      const profile = await FacultyProfile.findOneAndUpdate(
        { faculty: user._id },
        {
          $set: {
            faculty: user._id,
            employeeId: empCheck.normalized,
            department: department._id,
            designation: String(designation || existingProfile?.designation || "Faculty").trim(),
            facultyStatus: validStatus,
            verifiedBy: validStatus === "APPROVED" ? adminId : null,
            verifiedAt: validStatus === "APPROVED" ? new Date() : null,
            rejectionReason: "",
          },
        },
        { upsert: true, new: true }
      );

      if (validStatus === "APPROVED") {
        await StaffDepartment.updateOne(
          { staff: user._id, department: department._id },
          { $setOnInsert: { assignedBy: adminId } },
          { upsert: true }
        );
        if (Array.isArray(subjectIds)) {
          await syncFacultySubjectAssignments(user._id, subjectIds);
        }
      }

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: validStatus,
        profileCompleted: validStatus === "APPROVED",
      });

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_UPDATED_FACULTY_ASSIGNMENT",
        entityType: "FacultyProfile",
        entityId: profile._id,
        metadata: {
          facultyId: String(user._id),
          employeeId: empCheck.normalized,
          departmentId: String(department._id),
          subjectIds: Array.isArray(subjectIds) ? subjectIds : undefined,
          facultyStatus: validStatus,
        },
      });
    } else if (user.role === "hod") {
      const {
        employeeId,
        departmentId,
        designation,
        departmentAssignmentStatus = "APPROVED",
      } = req.body;

      if (!departmentId) {
        return res.status(400).json({ success: false, message: "departmentId is required" });
      }
      if (!ensureValidObjectId(departmentId, res, "department ID")) return;

      const existingProfile = await HodProfile.findOne({ hod: user._id }).lean();
      const targetEmp = employeeId !== undefined ? employeeId : existingProfile?.employeeId;
      const empCheck = validateEmployeeIdFormat(targetEmp);
      if (!empCheck.valid) {
        return res.status(400).json({ success: false, message: empCheck.message });
      }

      const [dupHod, dupFac, department] = await Promise.all([
        HodProfile.findOne({ employeeId: empCheck.normalized, hod: { $ne: user._id } }).select("_id").lean(),
        FacultyProfile.findOne({ employeeId: empCheck.normalized, faculty: { $ne: user._id } }).select("_id").lean(),
        Course.findOne({ _id: departmentId, isActive: true }).lean(),
      ]);
      if (dupHod || dupFac) {
        return res.status(409).json({
          success: false,
          message: "This employee ID is already assigned to another account",
        });
      }
      if (!department) {
        return res.status(404).json({ success: false, message: "Department not found" });
      }

      const validStatus = ["INCOMPLETE", "PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(
        departmentAssignmentStatus
      )
        ? departmentAssignmentStatus
        : "APPROVED";

      const profile = await HodProfile.findOneAndUpdate(
        { hod: user._id },
        {
          $set: {
            hod: user._id,
            employeeId: empCheck.normalized,
            department: department._id,
            designation: String(designation || existingProfile?.designation || "Head of Department").trim(),
            departmentAssignmentStatus: validStatus,
            verifiedBy: validStatus === "APPROVED" ? adminId : null,
            verifiedAt: validStatus === "APPROVED" ? new Date() : null,
            rejectionReason: "",
          },
        },
        { upsert: true, new: true }
      );

      if (validStatus === "APPROVED") {
        await HODDepartment.deleteMany({ hod: user._id, department: { $ne: department._id } });
        await HODDepartment.updateOne(
          { hod: user._id, department: department._id },
          { $setOnInsert: { assignedBy: adminId } },
          { upsert: true }
        );
      }

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: validStatus,
        profileCompleted: validStatus === "APPROVED",
      });

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_UPDATED_HOD_ASSIGNMENT",
        entityType: "HodProfile",
        entityId: profile._id,
        metadata: {
          hodId: String(user._id),
          employeeId: empCheck.normalized,
          departmentId: String(department._id),
          departmentAssignmentStatus: validStatus,
        },
      });
    }

    const updatedUser = await User.findById(user._id).select("-password -refreshToken").lean();
    return res.json({
      success: true,
      message: "Academic assignment updated",
      user: await resolveUserSessionState(updatedUser),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate roll number or employee ID",
      });
    }
    console.error("Update academic assignment error:", error);
    return res.status(500).json({ success: false, message: "Failed to update academic assignment" });
  }
};

exports.approveUser = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "user ID")) return;
    const adminId = adminIdOf(req);

    const user = await User.findById(req.params.id).select("-password -refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.role === "student") {
      const profile = await StudentProfile.findOne({ student: user._id });
      if (!profile) {
        return res.status(400).json({
          success: false,
          message: "Student has not submitted onboarding details yet",
        });
      }

      const courseId = req.body.courseId || profile.course;
      const classId = req.body.classId || profile.class;
      const academicYear = req.body.academicYear || profile.academicYear;

      if (!profile.rollNumber || !courseId || !classId) {
        return res.status(400).json({
          success: false,
          message: "Roll number, course, and class are required before approval",
        });
      }

      const [course, klass] = await Promise.all([
        Course.findOne({ _id: courseId, isActive: true }).lean(),
        Class.findOne({ _id: classId, isActive: true }).lean(),
      ]);
      if (!course || !klass || String(klass.course) !== String(course._id)) {
        return res.status(400).json({
          success: false,
          message: "Referenced course and class are invalid or do not match",
        });
      }

      profile.course = course._id;
      profile.department = course._id;
      profile.class = klass._id;
      profile.academicYear = String(academicYear || klass.academicYear || "").trim();
      profile.year = klass.year || profile.year;
      profile.semester = klass.semester || profile.semester;
      profile.section = klass.section || profile.section;
      profile.enrollmentStatus = "APPROVED";
      profile.verifiedBy = adminId;
      profile.verifiedAt = new Date();
      profile.rejectionReason = "";
      await profile.save();

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: "APPROVED",
        profileCompleted: true,
      });

      await Notification.create({
        kind: "announcement",
        title: "Enrollment approved",
        message: `Your enrollment in ${course.name} (${klass.name}) has been verified.`,
        class: klass._id,
        section: profile.section || null,
        targetKey: `approval:student:${user._id}:${crypto.randomUUID()}`,
        link: "/student",
        createdBy: adminId,
      }).catch(() => {});

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_APPROVED_STUDENT",
        entityType: "StudentProfile",
        entityId: profile._id,
        metadata: { studentId: String(user._id), rollNumber: profile.rollNumber, classId: String(klass._id) },
      });
    } else if (user.role === "staff") {
      const profile = await FacultyProfile.findOne({ faculty: user._id });
      if (!profile) {
        return res.status(400).json({
          success: false,
          message: "Faculty has not submitted onboarding details yet",
        });
      }

      const departmentId = req.body.departmentId || profile.department;
      if (!profile.employeeId || !departmentId) {
        return res.status(400).json({
          success: false,
          message: "Employee ID and department are required before approval",
        });
      }

      const department = await Course.findOne({ _id: departmentId, isActive: true }).lean();
      if (!department) {
        return res.status(404).json({ success: false, message: "Department not found" });
      }

      profile.department = department._id;
      if (req.body.designation) profile.designation = String(req.body.designation).trim();
      profile.facultyStatus = "APPROVED";
      profile.verifiedBy = adminId;
      profile.verifiedAt = new Date();
      profile.rejectionReason = "";
      await profile.save();

      await StaffDepartment.updateOne(
        { staff: user._id, department: department._id },
        { $setOnInsert: { assignedBy: adminId } },
        { upsert: true }
      );

      const subjectIds = Array.isArray(req.body.subjectIds)
        ? req.body.subjectIds
        : profile.requestedSubjects;
      if (Array.isArray(subjectIds) && subjectIds.length > 0) {
        await syncFacultySubjectAssignments(user._id, subjectIds);
      }

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: "APPROVED",
        profileCompleted: true,
      });

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_APPROVED_FACULTY",
        entityType: "FacultyProfile",
        entityId: profile._id,
        metadata: { facultyId: String(user._id), employeeId: profile.employeeId, departmentId: String(department._id) },
      });
    } else if (user.role === "hod") {
      const profile = await HodProfile.findOne({ hod: user._id });
      if (!profile) {
        return res.status(400).json({
          success: false,
          message: "HOD has not submitted onboarding details yet",
        });
      }

      const departmentId = req.body.departmentId || profile.department;
      if (!profile.employeeId || !departmentId) {
        return res.status(400).json({
          success: false,
          message: "Employee ID and department are required before approval",
        });
      }

      const department = await Course.findOne({ _id: departmentId, isActive: true }).lean();
      if (!department) {
        return res.status(404).json({ success: false, message: "Department not found" });
      }

      profile.department = department._id;
      if (req.body.designation) profile.designation = String(req.body.designation).trim();
      profile.departmentAssignmentStatus = "APPROVED";
      profile.verifiedBy = adminId;
      profile.verifiedAt = new Date();
      profile.rejectionReason = "";
      await profile.save();

      await HODDepartment.updateOne(
        { hod: user._id, department: department._id },
        { $setOnInsert: { assignedBy: adminId } },
        { upsert: true }
      );

      await syncUserOnboardingFields(user._id, {
        onboardingStatus: "APPROVED",
        profileCompleted: true,
      });

      await createAuditEntry({
        actor: adminId,
        action: "ADMIN_APPROVED_HOD",
        entityType: "HodProfile",
        entityId: profile._id,
        metadata: { hodId: String(user._id), employeeId: profile.employeeId, departmentId: String(department._id) },
      });
    } else {
      return res.status(400).json({ success: false, message: "Admin accounts do not require approval" });
    }

    const updated = await User.findById(user._id).select("-password -refreshToken").lean();
    return res.json({
      success: true,
      message: "User profile approved",
      user: await resolveUserSessionState(updated),
    });
  } catch (error) {
    console.error("Approve user error:", error);
    return res.status(500).json({ success: false, message: "Failed to approve user" });
  }
};

exports.rejectUser = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "user ID")) return;
    const adminId = adminIdOf(req);
    const reason = String(req.body.reason || req.body.rejectionReason || "").trim();

    if (!reason) {
      return res.status(400).json({ success: false, message: "Rejection reason is required" });
    }

    const user = await User.findById(req.params.id).select("-password -refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.role === "student") {
      await StudentProfile.findOneAndUpdate(
        { student: user._id },
        { $set: { enrollmentStatus: "REJECTED", rejectionReason: reason, verifiedBy: adminId, verifiedAt: new Date() } }
      );
    } else if (user.role === "staff") {
      await FacultyProfile.findOneAndUpdate(
        { faculty: user._id },
        { $set: { facultyStatus: "REJECTED", rejectionReason: reason, verifiedBy: adminId, verifiedAt: new Date() } }
      );
    } else if (user.role === "hod") {
      await HodProfile.findOneAndUpdate(
        { hod: user._id },
        { $set: { departmentAssignmentStatus: "REJECTED", rejectionReason: reason, verifiedBy: adminId, verifiedAt: new Date() } }
      );
    }

    await syncUserOnboardingFields(user._id, {
      onboardingStatus: "REJECTED",
      profileCompleted: false,
      rejectionReason: reason,
    });

    await createAuditEntry({
      actor: adminId,
      action: "ADMIN_REJECTED_ONBOARDING",
      entityType: "User",
      entityId: user._id,
      metadata: { role: user.role, reason },
    });

    const updated = await User.findById(user._id).select("-password -refreshToken").lean();
    return res.json({
      success: true,
      message: "Onboarding request rejected",
      user: await resolveUserSessionState(updated),
    });
  } catch (error) {
    console.error("Reject user error:", error);
    return res.status(500).json({ success: false, message: "Failed to reject user" });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "user ID")) return;
    const adminId = adminIdOf(req);
    if (String(req.params.id) === adminId) {
      return res.status(400).json({ success: false, message: "You cannot deactivate your own admin account" });
    }

    const user = await User.findById(req.params.id).select("-password -refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    if (!user.isActive) user.refreshToken = null;
    await user.save();

    await createAuditEntry({
      actor: adminId,
      action: user.isActive ? "ADMIN_REACTIVATED_USER" : "ADMIN_DEACTIVATED_USER",
      entityType: "User",
      entityId: user._id,
      metadata: { isActive: user.isActive },
    });

    return res.json({
      success: true,
      message: user.isActive ? "User reactivated" : "User deactivated",
      user: await resolveUserSessionState(user),
    });
  } catch (error) {
    console.error("Toggle user status error:", error);
    return res.status(500).json({ success: false, message: "Failed to update account status" });
  }
};

exports.listChangeRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && ["PENDING", "APPROVED", "REJECTED"].includes(String(req.query.status))) {
      filter.status = String(req.query.status);
    }
    const requests = await ProfileChangeRequest.find(filter)
      .populate("user", "_id name email role")
      .populate("reviewedBy", "_id name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json({ success: true, changeRequests: requests });
  } catch (error) {
    console.error("List change requests error:", error);
    return res.status(500).json({ success: false, message: "Failed to load change requests" });
  }
};

exports.approveChangeRequest = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "change request ID")) return;
    const adminId = adminIdOf(req);

    const request = await ProfileChangeRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: "Change request not found" });
    }
    if (request.status !== "PENDING") {
      return res.status(409).json({ success: false, message: "This change request has already been reviewed" });
    }

    const changes = request.requestedChanges || {};
    if (request.role === "student") {
      const profile = await StudentProfile.findOne({ student: request.user });
      if (!profile) {
        return res.status(404).json({ success: false, message: "Student profile not found" });
      }

      const approvedAt = new Date();
      const reviewNoteText = String(req.body.reviewNote || "Approved by administrator").trim();
      const touchesEnrollment = Boolean(
        changes.rollNumber ||
          changes.courseId ||
          changes.classId ||
          changes.academicYear ||
          changes.section !== undefined
      );

      // Record previous enrollment snapshot before applying approved academic changes
      if (touchesEnrollment) {
        profile.enrollmentHistory = profile.enrollmentHistory || [];
        profile.enrollmentHistory.push({
          rollNumber: profile.rollNumber || null,
          course: profile.course || null,
          class: profile.class || null,
          academicYear: profile.academicYear || "",
          year: profile.year || 1,
          semester: profile.semester || 1,
          section: profile.section || null,
          changedAt: approvedAt,
          changedBy: adminId,
          reason: request.reason || reviewNoteText,
        });
      }

      if (changes.rollNumber) {
        const rollCheck = validateRollNumberFormat(changes.rollNumber);
        if (!rollCheck.valid) {
          return res.status(400).json({ success: false, message: rollCheck.message });
        }
        const dup = await StudentProfile.findOne({
          rollNumber: rollCheck.normalized,
          student: { $ne: request.user },
        })
          .select("_id")
          .lean();
        if (dup) {
          return res.status(409).json({
            success: false,
            message: "Requested roll number is now assigned to another student",
          });
        }
        profile.rollNumber = rollCheck.normalized;
      }

      if (changes.courseId || changes.classId || changes.academicYear) {
        const targetCourseId = changes.courseId || profile.course;
        const targetClassId = changes.classId || profile.class;
        const [course, klass] = await Promise.all([
          Course.findOne({ _id: targetCourseId, isActive: true }).lean(),
          Class.findOne({ _id: targetClassId, isActive: true }).lean(),
        ]);
        if (!course || !klass || String(klass.course) !== String(course._id)) {
          return res.status(400).json({ success: false, message: "Invalid target course or class" });
        }

        profile.course = course._id;
        profile.department = course._id;
        profile.class = klass._id;
        profile.academicYear = changes.academicYear || klass.academicYear || profile.academicYear;
        profile.year = klass.year || profile.year;
        profile.semester = klass.semester || profile.semester;
        profile.section = changes.section !== undefined ? changes.section : klass.section || profile.section;
      } else if (changes.section !== undefined) {
        profile.section = changes.section ? String(changes.section).trim().toUpperCase() : null;
      }

      if (changes.name !== undefined || changes.phone !== undefined || changes.profileImage !== undefined) {
        const userUpdates = {};
        if (changes.name !== undefined) userUpdates.name = String(changes.name).trim();
        if (changes.phone !== undefined) userUpdates.phone = String(changes.phone).trim().slice(0, 30);
        if (changes.profileImage !== undefined) {
          userUpdates.profileImage = String(changes.profileImage).trim().slice(0, 500);
        }
        await User.findByIdAndUpdate(request.user, { $set: userUpdates });
      }

      profile.enrollmentStatus = "APPROVED";
      profile.verifiedBy = adminId;
      profile.verifiedAt = approvedAt;
      await profile.save();

      await Notification.create({
        kind: "announcement",
        title: "Profile change approved",
        message: `Your ${request.requestType.replace(/_/g, " ").toLowerCase()} request has been approved.`,
        class: profile.class,
        section: profile.section || null,
        targetKey: `change-approved:${request._id}:${crypto.randomUUID()}`,
        link: "/student/profile",
        createdBy: adminId,
      }).catch(() => {});
    } else if (request.role === "staff") {
      if (changes.departmentId) {
        const dept = await Course.findOne({ _id: changes.departmentId, isActive: true }).lean();
        if (!dept) return res.status(404).json({ success: false, message: "Target department not found" });
        await FacultyProfile.findOneAndUpdate(
          { faculty: request.user },
          { $set: { department: dept._id, verifiedBy: adminId, verifiedAt: new Date() } }
        );
        await StaffDepartment.updateOne(
          { staff: request.user, department: dept._id },
          { $setOnInsert: { assignedBy: adminId } },
          { upsert: true }
        );
      }
      if (Array.isArray(changes.subjectIds) && changes.subjectIds.length > 0) {
        await syncFacultySubjectAssignments(request.user, changes.subjectIds);
      }
    } else if (request.role === "hod") {
      if (!changes.departmentId) {
        return res.status(400).json({ success: false, message: "Target departmentId is missing" });
      }
      const dept = await Course.findOne({ _id: changes.departmentId, isActive: true }).lean();
      if (!dept) return res.status(404).json({ success: false, message: "Target department not found" });

      await HodProfile.findOneAndUpdate(
        { hod: request.user },
        { $set: { department: dept._id, departmentAssignmentStatus: "APPROVED", verifiedBy: adminId, verifiedAt: new Date() } }
      );
      await HODDepartment.deleteMany({ hod: request.user, department: { $ne: dept._id } });
      await HODDepartment.updateOne(
        { hod: request.user, department: dept._id },
        { $setOnInsert: { assignedBy: adminId } },
        { upsert: true }
      );
    }

    request.status = "APPROVED";
    request.reviewedBy = adminId;
    request.reviewedAt = new Date();
    request.reviewNote = String(req.body.reviewNote || "Approved by administrator").trim();
    await request.save();

    await createAuditEntry({
      actor: adminId,
      action: "ADMIN_APPROVED_CHANGE_REQUEST",
      entityType: "ProfileChangeRequest",
      entityId: request._id,
      metadata: { targetUser: String(request.user), requestType: request.requestType },
    });

    return res.json({
      success: true,
      message: "Change request approved and applied",
      changeRequest: request,
    });
  } catch (error) {
    console.error("Approve change request error:", error);
    return res.status(500).json({ success: false, message: "Failed to approve change request" });
  }
};

exports.rejectChangeRequest = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "change request ID")) return;
    const adminId = adminIdOf(req);
    const reviewNote = String(req.body.reviewNote || req.body.reason || "").trim();
    if (!reviewNote) {
      return res.status(400).json({ success: false, message: "Rejection reason is required" });
    }

    const request = await ProfileChangeRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: "Change request not found" });
    }
    if (request.status !== "PENDING") {
      return res.status(409).json({ success: false, message: "This change request has already been reviewed" });
    }

    request.status = "REJECTED";
    request.reviewedBy = adminId;
    request.reviewedAt = new Date();
    request.reviewNote = reviewNote;
    await request.save();

    await createAuditEntry({
      actor: adminId,
      action: "ADMIN_REJECTED_CHANGE_REQUEST",
      entityType: "ProfileChangeRequest",
      entityId: request._id,
      metadata: { targetUser: String(request.user), reviewNote },
    });

    return res.json({
      success: true,
      message: "Change request rejected",
      changeRequest: request,
    });
  } catch (error) {
    console.error("Reject change request error:", error);
    return res.status(500).json({ success: false, message: "Failed to reject change request" });
  }
};

exports.listEnrollmentRecords = async (_req, res) => {
  try {
    const records = await EnrollmentRecord.find({ isActive: true })
      .populate("course", "_id name code")
      .populate("class", "_id name section academicYear")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.json({ success: true, records });
  } catch (error) {
    console.error("List enrollment records error:", error);
    return res.status(500).json({ success: false, message: "Failed to load enrollment records" });
  }
};

exports.createEnrollmentRecord = async (req, res) => {
  try {
    const adminId = adminIdOf(req);
    const { rollNumber, email = "", courseId, classId, academicYear, section } = req.body;
    const rollCheck = validateRollNumberFormat(rollNumber);
    if (!rollCheck.valid) {
      return res.status(400).json({ success: false, message: rollCheck.message });
    }
    if (!courseId || !classId) {
      return res.status(400).json({ success: false, message: "courseId and classId are required" });
    }
    if (!ensureValidObjectId(courseId, res, "course ID")) return;
    if (!ensureValidObjectId(classId, res, "class ID")) return;

    const [course, klass] = await Promise.all([
      Course.findById(courseId).lean(),
      Class.findById(classId).lean(),
    ]);
    if (!course || !klass || String(klass.course) !== String(course._id)) {
      return res.status(400).json({ success: false, message: "Invalid course or class relationship" });
    }

    const record = await EnrollmentRecord.findOneAndUpdate(
      { rollNumber: rollCheck.normalized },
      {
        $set: {
          rollNumber: rollCheck.normalized,
          email: String(email || "").trim().toLowerCase(),
          course: course._id,
          class: klass._id,
          academicYear: String(academicYear || klass.academicYear || "").trim(),
          year: klass.year || 1,
          semester: klass.semester || 1,
          section: section ? String(section).trim().toUpperCase() : klass.section || null,
          isActive: true,
          createdBy: adminId,
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Create enrollment record error:", error);
    return res.status(500).json({ success: false, message: "Failed to save enrollment record" });
  }
};
