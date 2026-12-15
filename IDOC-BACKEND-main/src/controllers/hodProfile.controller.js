const User = require("../models/User");
const HodProfile = require("../models/HodProfile");
const Course = require("../models/Course");
const ProfileChangeRequest = require("../models/ProfileChangeRequest");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  createAuditEntry,
  resolveUserSessionState,
} = require("../services/onboarding.service");

const idOf = (req) => String(req.user?.id || req.user?._id);

exports.getHodProfile = async (req, res) => {
  try {
    if (req.user.role !== "hod") {
      return res.status(403).json({ success: false, message: "HOD account required" });
    }

    const userId = idOf(req);
    const [user, changeRequests] = await Promise.all([
      User.findById(userId).select("-password -refreshToken").lean(),
      ProfileChangeRequest.find({ user: userId }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: "HOD user not found" });
    }

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      user: sessionUser,
      profile: sessionUser?.profile || null,
      changeRequests,
    });
  } catch (error) {
    console.error("Get HOD profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to load HOD profile" });
  }
};

exports.updateHodPersonalProfile = async (req, res) => {
  try {
    if (req.user.role !== "hod") {
      return res.status(403).json({ success: false, message: "HOD account required" });
    }

    const forbiddenKeys = [
      "role",
      "userId",
      "hod",
      "employeeId",
      "department",
      "departmentId",
      "departmentAssignmentStatus",
      "onboardingStatus",
      "profileCompleted",
    ];
    for (const key of forbiddenKeys) {
      if (req.body[key] !== undefined) {
        return res.status(403).json({
          success: false,
          message: `Cannot directly modify '${key}'. Department changes require administrator approval.`,
        });
      }
    }

    const userId = idOf(req);
    const { name, phone, profileImage, designation } = req.body;
    const userUpdates = {};

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (cleanName.length < 2) {
        return res.status(400).json({ success: false, message: "Name must be at least 2 characters" });
      }
      userUpdates.name = cleanName;
    }
    if (phone !== undefined) userUpdates.phone = String(phone).trim().slice(0, 30);
    if (profileImage !== undefined) userUpdates.profileImage = String(profileImage).trim().slice(0, 500);

    const user = await User.findByIdAndUpdate(userId, { $set: userUpdates }, { new: true })
      .select("-password -refreshToken")
      .lean();

    if (designation !== undefined && String(designation).trim()) {
      await HodProfile.findOneAndUpdate(
        { hod: userId },
        { $set: { designation: String(designation).trim().slice(0, 100) } }
      );
    }

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      message: "Personal details updated",
      user: sessionUser,
    });
  } catch (error) {
    console.error("Update HOD profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to update HOD profile" });
  }
};

exports.requestHodDepartmentChange = async (req, res) => {
  try {
    if (req.user.role !== "hod") {
      return res.status(403).json({ success: false, message: "HOD account required" });
    }

    const userId = idOf(req);
    const { departmentId, reason = "" } = req.body;

    if (!departmentId) {
      return res.status(400).json({ success: false, message: "Target departmentId is required" });
    }
    if (!ensureValidObjectId(departmentId, res, "department ID")) return;

    const pendingExisting = await ProfileChangeRequest.findOne({
      user: userId,
      status: "PENDING",
    }).lean();
    if (pendingExisting) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending department change request",
      });
    }

    const department = await Course.findOne({ _id: departmentId, isActive: true })
      .select("_id name code")
      .lean();
    if (!department) {
      return res.status(404).json({ success: false, message: "Department not found" });
    }

    const user = await User.findById(userId).select("-password -refreshToken").lean();
    const sessionUser = await resolveUserSessionState(user);

    const changeRequest = await ProfileChangeRequest.create({
      user: userId,
      role: "hod",
      requestType: "DEPARTMENT_CHANGE",
      currentSnapshot: {
        employeeId: sessionUser?.profile?.employeeId || "",
        departmentId: sessionUser?.profile?.department?._id
          ? String(sessionUser.profile.department._id)
          : null,
        departmentName: sessionUser?.profile?.department?.name || "",
      },
      requestedChanges: {
        departmentId: String(department._id),
        departmentName: department.name,
      },
      reason: String(reason || "").trim().slice(0, 500),
      status: "PENDING",
    });

    await createAuditEntry({
      actor: userId,
      action: "HOD_CHANGE_REQUEST_CREATED",
      entityType: "ProfileChangeRequest",
      entityId: changeRequest._id,
      metadata: { departmentId: String(department._id) },
    });

    return res.status(201).json({
      success: true,
      message: "Department change request submitted for administrator review",
      changeRequest,
    });
  } catch (error) {
    console.error("HOD change request error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit department change request" });
  }
};
