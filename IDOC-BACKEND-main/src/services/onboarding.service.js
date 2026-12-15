const mongoose = require("mongoose");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const FacultyProfile = require("../models/FacultyProfile");
const HodProfile = require("../models/HodProfile");
const StaffDepartment = require("../models/StaffDepartment");
const HODDepartment = require("../models/HODDepartment");
const SubjectAssignment = require("../models/subjectAssignment.model");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const ProfileChangeRequest = require("../models/ProfileChangeRequest");
const AuditLog = require("../models/AuditLog");

const ROLE_DASHBOARD = {
  student: "/student",
  staff: "/staff",
  hod: "/hod",
  admin: "/admin/dashboard",
};

const ROLE_ONBOARDING = {
  student: "/onboarding/student",
  staff: "/onboarding/faculty",
  hod: "/onboarding/hod",
};

function normalizeRollNumber(value) {
  return String(value || "").trim().replace(/\s+/g, "").toUpperCase();
}

function normalizeEmployeeId(value) {
  return String(value || "").trim().replace(/\s+/g, "").toUpperCase();
}

function validateRollNumberFormat(value) {
  const normalized = normalizeRollNumber(value);
  if (!normalized) {
    return { valid: false, normalized, message: "Roll number is required" };
  }
  const patternStr = process.env.ROLL_NUMBER_PATTERN || "^[A-Z0-9][A-Z0-9/-]{3,24}$";
  const regex = new RegExp(patternStr);
  if (!regex.test(normalized)) {
    return {
      valid: false,
      normalized,
      message: "Roll number must be 4–25 alphanumeric characters (letters, numbers, - or /)",
    };
  }
  return { valid: true, normalized };
}

function validateEmployeeIdFormat(value) {
  const normalized = normalizeEmployeeId(value);
  if (!normalized) {
    return { valid: false, normalized, message: "Employee ID is required" };
  }
  const patternStr = process.env.EMPLOYEE_ID_PATTERN || "^[A-Z0-9][A-Z0-9/-]{2,24}$";
  const regex = new RegExp(patternStr);
  if (!regex.test(normalized)) {
    return {
      valid: false,
      normalized,
      message: "Employee ID must be 3–25 alphanumeric characters (letters, numbers, - or /)",
    };
  }
  return { valid: true, normalized };
}

async function createAuditEntry({ actor, action, entityType, entityId, metadata = {} }) {
  try {
    if (!actor || !entityId) return;
    await AuditLog.create({ actor, action, entityType, entityId, metadata });
  } catch (err) {
    console.error("Audit log error:", err.message);
  }
}

async function resolveStudentState(userId) {
  const profile = await StudentProfile.findOne({ student: userId })
    .populate("course", "name code durationYears")
    .populate("department", "name code")
    .populate({
      path: "class",
      select: "name course year semester section academicYear",
      populate: { path: "course", select: "name code" },
    })
    .lean();

  if (!profile) {
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: "",
      profile: null,
    };
  }

  const effectiveCourse = profile.course || profile.class?.course || null;
  const effectiveAcademicYear = profile.academicYear || profile.class?.academicYear || "";
  const hasAllRequiredFields = Boolean(
    profile.rollNumber &&
      profile.class &&
      effectiveCourse &&
      effectiveAcademicYear
  );

  if (profile.enrollmentStatus === "PENDING_APPROVAL") {
    return {
      profileCompleted: false,
      onboardingStatus: "PENDING_APPROVAL",
      academicAssignmentStatus: "PENDING_APPROVAL",
      rejectionReason: "",
      profile,
    };
  }

  if (profile.enrollmentStatus === "REJECTED") {
    return {
      profileCompleted: false,
      onboardingStatus: "REJECTED",
      academicAssignmentStatus: "REJECTED",
      rejectionReason: profile.rejectionReason || "",
      profile,
    };
  }

  if (!hasAllRequiredFields || profile.enrollmentStatus === "INCOMPLETE") {
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: profile.rejectionReason || "",
      profile,
    };
  }

  return {
    profileCompleted: true,
    onboardingStatus: "APPROVED",
    academicAssignmentStatus: "APPROVED",
    rejectionReason: "",
    profile: {
      ...profile,
      course: effectiveCourse,
      department: profile.department || effectiveCourse,
      academicYear: effectiveAcademicYear,
    },
  };
}

async function resolveFacultyState(userId) {
  const [profile, staffDepts, subjectAssignments] = await Promise.all([
    FacultyProfile.findOne({ faculty: userId })
      .populate("department", "name code")
      .populate("requestedSubjects", "name code year semester class")
      .populate("requestedClasses", "name section academicYear")
      .lean(),
    StaffDepartment.find({ staff: userId })
      .populate("department", "name code")
      .lean(),
    SubjectAssignment.find({ staff: userId, isActive: true })
      .populate({
        path: "subject",
        select: "name code year semester class",
        populate: { path: "class", select: "name section academicYear course" },
      })
      .lean(),
  ]);

  const assignedDepartments = staffDepts.map((d) => d.department).filter(Boolean);
  const assignedSubjects = subjectAssignments.map((a) => a.subject).filter(Boolean);
  const classMap = new Map();
  for (const subj of assignedSubjects) {
    if (subj.class?._id) {
      classMap.set(String(subj.class._id), subj.class);
    }
  }
  const assignedClasses = Array.from(classMap.values());

  if (!profile) {
    // Preserve legacy faculty accounts that already have verified department & subject assignments
    if (assignedDepartments.length > 0 && assignedSubjects.length > 0) {
      return {
        profileCompleted: true,
        onboardingStatus: "APPROVED",
        academicAssignmentStatus: "APPROVED",
        rejectionReason: "",
        profile: {
          employeeId: null,
          department: assignedDepartments[0],
          designation: "Faculty",
          facultyStatus: "APPROVED",
          assignedDepartments,
          assignedSubjects,
          assignedClasses,
        },
      };
    }
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: "",
      profile: {
        employeeId: null,
        department: assignedDepartments[0] || null,
        designation: "",
        facultyStatus: "INCOMPLETE",
        assignedDepartments,
        assignedSubjects,
        assignedClasses,
      },
    };
  }

  const status = profile.facultyStatus || "INCOMPLETE";
  const effectiveDept = profile.department || assignedDepartments[0] || null;

  if (status === "PENDING_APPROVAL") {
    return {
      profileCompleted: false,
      onboardingStatus: "PENDING_APPROVAL",
      academicAssignmentStatus: "PENDING_APPROVAL",
      rejectionReason: "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
        assignedSubjects,
        assignedClasses,
      },
    };
  }

  if (status === "REJECTED") {
    return {
      profileCompleted: false,
      onboardingStatus: "REJECTED",
      academicAssignmentStatus: "REJECTED",
      rejectionReason: profile.rejectionReason || "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
        assignedSubjects,
        assignedClasses,
      },
    };
  }

  if (status !== "APPROVED" || !effectiveDept || !profile.employeeId) {
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: profile.rejectionReason || "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
        assignedSubjects,
        assignedClasses,
      },
    };
  }

  return {
    profileCompleted: true,
    onboardingStatus: "APPROVED",
    academicAssignmentStatus: "APPROVED",
    rejectionReason: "",
    profile: {
      ...profile,
      department: effectiveDept,
      assignedDepartments,
      assignedSubjects,
      assignedClasses,
    },
  };
}

async function resolveHodState(userId) {
  const [profile, hodDepts] = await Promise.all([
    HodProfile.findOne({ hod: userId }).populate("department", "name code").lean(),
    HODDepartment.find({ hod: userId }).populate("department", "name code").lean(),
  ]);

  const assignedDepartments = hodDepts.map((d) => d.department).filter(Boolean);

  if (!profile) {
    if (assignedDepartments.length > 0) {
      return {
        profileCompleted: true,
        onboardingStatus: "APPROVED",
        academicAssignmentStatus: "APPROVED",
        rejectionReason: "",
        profile: {
          employeeId: null,
          department: assignedDepartments[0],
          designation: "Head of Department",
          departmentAssignmentStatus: "APPROVED",
          assignedDepartments,
        },
      };
    }
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: "",
      profile: null,
    };
  }

  const status = profile.departmentAssignmentStatus || "INCOMPLETE";
  const effectiveDept = profile.department || assignedDepartments[0] || null;

  if (status === "PENDING_APPROVAL") {
    return {
      profileCompleted: false,
      onboardingStatus: "PENDING_APPROVAL",
      academicAssignmentStatus: "PENDING_APPROVAL",
      rejectionReason: "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
      },
    };
  }

  if (status === "REJECTED") {
    return {
      profileCompleted: false,
      onboardingStatus: "REJECTED",
      academicAssignmentStatus: "REJECTED",
      rejectionReason: profile.rejectionReason || "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
      },
    };
  }

  if (status !== "APPROVED" || !effectiveDept) {
    return {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: profile.rejectionReason || "",
      profile: {
        ...profile,
        department: effectiveDept,
        assignedDepartments,
      },
    };
  }

  return {
    profileCompleted: true,
    onboardingStatus: "APPROVED",
    academicAssignmentStatus: "APPROVED",
    rejectionReason: "",
    profile: {
      ...profile,
      department: effectiveDept,
      assignedDepartments,
    },
  };
}

async function resolveUserSessionState(userDoc) {
  if (!userDoc) return null;
  const userId = String(userDoc._id || userDoc.id);
  const role = userDoc.role;
  const dashboardRoute = ROLE_DASHBOARD[role] || "/login";

  let roleState;
  if (role === "admin") {
    roleState = {
      profileCompleted: true,
      onboardingStatus: "APPROVED",
      academicAssignmentStatus: "APPROVED",
      rejectionReason: "",
      profile: null,
    };
  } else if (role === "student") {
    roleState = await resolveStudentState(userId);
  } else if (role === "staff") {
    roleState = await resolveFacultyState(userId);
  } else if (role === "hod") {
    roleState = await resolveHodState(userId);
  } else {
    roleState = {
      profileCompleted: false,
      onboardingStatus: "INCOMPLETE",
      academicAssignmentStatus: "INCOMPLETE",
      rejectionReason: "",
      profile: null,
    };
  }

  let redirectTo = dashboardRoute;
  if (role !== "admin") {
    if (roleState.onboardingStatus === "PENDING_APPROVAL" || roleState.onboardingStatus === "REJECTED") {
      redirectTo = "/onboarding/pending";
    } else if (!roleState.profileCompleted || roleState.onboardingStatus === "INCOMPLETE") {
      redirectTo = ROLE_ONBOARDING[role] || "/login";
    }
  }

  let pendingChangeRequestCount = 0;
  if (role !== "admin" && roleState.profileCompleted) {
    try {
      const hasCustomStub = ProfileChangeRequest.countDocuments !== mongoose.Model.countDocuments;
      if (mongoose.connection?.readyState === 1 || hasCustomStub) {
        pendingChangeRequestCount = await ProfileChangeRequest.countDocuments({
          user: userId,
          status: "PENDING",
        });
      }
    } catch {
      pendingChangeRequestCount = 0;
    }
  }

  const workflowState =
    role === "admin"
      ? "ACTIVE"
      : roleState.profileCompleted && roleState.onboardingStatus === "APPROVED"
        ? pendingChangeRequestCount > 0
          ? "CHANGE_REQUEST_PENDING"
          : "ACTIVE"
        : roleState.onboardingStatus;

  return {
    id: userId,
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone || "",
    profileImage: userDoc.profileImage || "",
    role,
    isActive: userDoc.isActive !== false,
    profileCompleted: roleState.profileCompleted,
    onboardingStatus: roleState.onboardingStatus,
    academicAssignmentStatus: roleState.academicAssignmentStatus,
    workflowState,
    pendingChangeRequestCount,
    rejectionReason: roleState.rejectionReason || userDoc.rejectionReason || "",
    dashboardRoute,
    redirectTo,
    lastLogin: userDoc.lastLogin || null,
    profile: roleState.profile,
  };
}

async function syncUserOnboardingFields(userId, { onboardingStatus, profileCompleted, rejectionReason = "" }) {
  await User.findByIdAndUpdate(userId, {
    $set: {
      onboardingStatus,
      profileCompleted: Boolean(profileCompleted),
      rejectionReason: rejectionReason || "",
    },
  });
}

module.exports = {
  ROLE_DASHBOARD,
  ROLE_ONBOARDING,
  normalizeRollNumber,
  normalizeEmployeeId,
  validateRollNumberFormat,
  validateEmployeeIdFormat,
  createAuditEntry,
  resolveUserSessionState,
  syncUserOnboardingFields,
};
