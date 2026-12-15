const Subject = require("../models/Subject");
const Class = require("../models/Class");
const StudentProfile = require("../models/StudentProfile");
const SubjectAssignment = require("../models/subjectAssignment.model");
const departmentAccess = require("./departmentAccess.service");

const idOf = (user) => user?.id || user?._id;

/**
 * Resolve all class IDs a student can access:
 * their enrolled class plus all active classes belonging to the same course.
 */
exports.getStudentAccessibleClassIds = async (studentId) => {
  if (!studentId) {
    return { profile: null, classIds: [], courseId: null };
  }

  const profile = await StudentProfile.findOne({ student: studentId })
    .select("class year semester section enrollmentStatus rollNumber")
    .lean();

  if (
    !profile ||
    !profile.class ||
    (profile.enrollmentStatus && profile.enrollmentStatus !== "APPROVED")
  ) {
    return { profile: null, classIds: [], courseId: null };
  }

  const studentClass = await Class.findById(profile.class).select("course").lean();
  const courseId = studentClass?.course || null;

  if (!courseId) {
    return { profile, classIds: [profile.class], courseId: null };
  }

  const courseClasses = await Class.find({
    course: courseId,
    isActive: true,
  }).distinct("_id");

  const classIdSet = new Set(courseClasses.map((id) => String(id)));
  classIdSet.add(String(profile.class));

  return {
    profile,
    classIds: Array.from(classIdSet),
    courseId,
  };
};

exports.canManageSubject = async (user, subjectId) => {
  if (user?.role === "admin") return true;
  if (user?.role === "staff") {
    return !!(await SubjectAssignment.exists({
      subject: subjectId,
      staff: idOf(user),
      isActive: true,
    }));
  }
  if (user?.role === "hod") {
    const subject = await Subject.findById(subjectId).select("class").lean();
    return !!subject && departmentAccess.classIsInDepartment(user, subject.class);
  }
  return false;
};

exports.canViewSubject = async (user, subjectId) => {
  if (["admin", "staff", "hod"].includes(user?.role)) {
    return exports.canManageSubject(user, subjectId);
  }
  if (user?.role !== "student") return false;

  const [subject, access] = await Promise.all([
    Subject.findById(subjectId).select("class isActive").lean(),
    exports.getStudentAccessibleClassIds(idOf(user)),
  ]);

  if (!subject || subject.isActive === false) return false;
  return access.classIds.some((id) => String(id) === String(subject.class));
};
