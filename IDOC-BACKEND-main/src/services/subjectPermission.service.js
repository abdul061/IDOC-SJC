const Subject = require("../models/Subject");
const StudentProfile = require("../models/StudentProfile");
const SubjectAssignment = require("../models/subjectAssignment.model");
const departmentAccess = require("./departmentAccess.service");
const idOf = user => user?.id || user?._id;

exports.canManageSubject = async (user, subjectId) => {
  if (user?.role === "admin") return true;
  if (user?.role === "staff") return !!(await SubjectAssignment.exists({ subject: subjectId, staff: idOf(user), isActive: true }));
  if (user?.role === "hod") {
    const subject = await Subject.findById(subjectId).select("class").lean();
    return !!subject && departmentAccess.classIsInDepartment(user, subject.class);
  }
  return false;
};
exports.canViewSubject = async (user, subjectId) => {
  if (["admin", "staff", "hod"].includes(user?.role)) return exports.canManageSubject(user, subjectId);
  if (user?.role !== "student") return false;
  const [subject, profile] = await Promise.all([Subject.findById(subjectId).select("class").lean(), StudentProfile.findOne({ student: idOf(user) }).select("class").lean()]);
  return !!subject && !!profile && String(subject.class) === String(profile.class);
};
