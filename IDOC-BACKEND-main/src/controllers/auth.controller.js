const User = require("../models/User");
const { resolveUserSessionState } = require("../services/onboarding.service");

const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId)
      .select("-password -refreshToken")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated",
      });
    }

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      user: sessionUser,
    });
  } catch (error) {
    console.error("Get current user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch current user",
    });
  }
};

const updateCurrentUserPersonal = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { name, phone, profileImage } = req.body;

    const existingUser = await User.findById(userId).select("-password -refreshToken").lean();
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (existingUser.role === "student") {
      const existingSession = await resolveUserSessionState(existingUser);
      if (existingSession?.profileCompleted && existingSession?.onboardingStatus === "APPROVED") {
        return res.status(403).json({
          success: false,
          message: "Onboarded students must submit profile changes via a change request for admin approval.",
        });
      }
    }

    const updates = {};
    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed || trimmed.length < 2) {
        return res.status(400).json({
          success: false,
          message: "Valid full name is required",
        });
      }
      updates.name = trimmed;
    }
    if (phone !== undefined) {
      updates.phone = String(phone).trim().slice(0, 30);
    }
    if (profileImage !== undefined) {
      updates.profileImage = String(profileImage).trim().slice(0, 500);
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true }
    )
      .select("-password -refreshToken")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const sessionUser = await resolveUserSessionState(user);
    return res.status(200).json({
      success: true,
      user: sessionUser,
      message: "Personal details updated",
    });
  } catch (error) {
    console.error("Update current user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update personal details",
    });
  }
};

module.exports = {
  getCurrentUser,
  updateCurrentUserPersonal,
};
