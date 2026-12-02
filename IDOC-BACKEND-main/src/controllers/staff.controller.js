const User = require("../models/User");
const StaffDepartment = require("../models/StaffDepartment");
const departmentAccess = require("../services/departmentAccess.service");

const getStaffProfile = async (req, res) => {
  try {
    const staff = await User.findById(req.user.id).select(
      "-password -refreshToken"
    );

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff not found",
      });
    }

    return res.status(200).json({
      success: true,
      staff,
    });
  } catch (error) {
    console.error("Get staff profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
const getAllStaff = async (req, res) => {
  try {
    let filter = { role: "staff" };
    if (req.user.role === "hod") {
      const departments = await departmentAccess.departmentsFor(req.user);
      const authorized = await StaffDepartment.find({ department: { $in: departments } }).distinct("staff");
      filter._id = { $in: authorized };
    } else if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Only HOD or admin can list staff accounts" });
    const staff = await User.find(filter)
      .select("_id name email role isActive")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      staff,
    });
  } catch (error) {
    console.error("Get all staff error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch staff",
    });
  }
};
module.exports = {
  getStaffProfile,
  getAllStaff,
};
