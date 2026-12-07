const mongoose = require("mongoose");
const HODDepartment = require("../models/HODDepartment");
const Class = require("../models/Class");

const isObjectIdString = (s) => typeof s === "string" && /^[0-9a-fA-F]{24}$/.test(s);

const idOf = user => {
  const id = user?.id || user?._id;
  return id instanceof mongoose.Types.ObjectId ? id : (isObjectIdString(id) ? new mongoose.Types.ObjectId(id) : id);
};
exports.departmentsFor = async user => {
  if (user?.role === "admin") return null;
  if (user?.role !== "hod") return [];
  return HODDepartment.find({ hod: idOf(user) }).distinct("department");
};
exports.hasDepartment = async (user, departmentId) => {
  if (user?.role === "admin") return true;
  if (user?.role !== "hod") return false;
  return !!(await HODDepartment.exists({ hod: idOf(user), department: departmentId?._id || departmentId }));
};
exports.classesQueryFor = async user => {
  if (user?.role === "admin") return {};
  if (user?.role === "hod") {
    const departments = await exports.departmentsFor(user);
    return { course: { $in: departments } };
  }
  return null;
};
exports.classIsInDepartment = async (user, classId) => {
  if (user?.role === "admin") return true;
  if (user?.role !== "hod") return false;
  const row = await Class.findById(classId?._id || classId).select("course").lean();
  return !!row && exports.hasDepartment(user, row.course);
};
exports.idOf = idOf;
