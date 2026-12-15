const User = require("../models/User");
const FacultyProfile = require("../models/FacultyProfile");
const Course = require("../models/Course");
const Subject = require("../models/Subject");
const ProfileChangeRequest = require("../models/ProfileChangeRequest");
const { ensureValidObjectId } = require("../utils/validateObjectId");
const {
  createAuditEntry,
  resolveUserSessionState,
} = require("../services/onboarding.service");

const idOf = (req) => String(req.user?.id || req.user?._id);

exports.getFacultyProfile = async (req, res) => {
  try {
    if (req.user.role !== "staff") {
      return res.status(403).json({ success: false, message: "Faculty account required" });
    }

    const userId = idOf(req);
    const [user, changeRequests] = await Promise.all([
      User.findById(userId).select("-password -refreshToken").lean(),
      ProfileChangeRequest.find({ user: userId }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: "Faculty user not found" });
    }

    const sessionUser = await resolveUserSessionState(user);

    return res.status(200).json({
      success: true,
      user: sessionUser,
      profile: sessionUser?.profile || null,
      changeRequests,
    });
  } catch (error) {
    console.error("Get faculty profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to load faculty profile" });
  }
};

exports.updateFacultyPersonalProfile = async (req, res) => {
  try {
    if (req.user.role !== "staff") {
      return res.status(403).json({ success: false, message: "Faculty account required" });
    }

    const forbiddenKeys = [
      "role",
      "userId",
      "faculty",
      "employeeId",
      "department",
      "departmentId",
      "assignedSubjects",
      "assignedClasses",
      "facultyStatus",
      "onboardingStatus",
      "profileCompleted",
    ];
    for (const key of forbiddenKeys) {
      if (req.body[key] !== undefined) {
        return res.status(403).json({
          success: false,
          message: `Cannot directly modify '${key}'. Submit an assignment change request for admin approval.`,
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
      await FacultyProfile.findOneAndUpdate(
        { faculty: userId },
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
    console.error("Update faculty profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to update faculty profile" });
  }
};

exports.requestFacultyChange = async (req, res) => {
  try {
    if (req.user.role !== "staff") {
      return res.status(403).json({ success: false, message: "Faculty account required" });
    }

    const userId = idOf(req);
    const { requestType, departmentId, subjectIds = [], reason = "" } = req.body;

    if (!["DEPARTMENT_CHANGE", "SUBJECT_ASSIGNMENT_CHANGE"].includes(requestType)) {
      return res.status(400).json({
        success: false,
        message: "Valid requestType (DEPARTMENT_CHANGE, SUBJECT_ASSIGNMENT_CHANGE) is required",
      });
    }

    const pendingExisting = await ProfileChangeRequest.findOne({
      user: userId,
      status: "PENDING",
    }).lean();
    if (pendingExisting) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending change request awaiting approval",
      });
    }

    let department = null;
    if (departmentId) {
      if (!ensureValidObjectId(departmentId, res, "department ID")) return;
      department = await Course.findOne({ _id: departmentId, isActive: true }).select("_id name code").lean();
      if (!department) {
        return res.status(404).json({ success: false, message: "Department not found" });
      }
    }

    let subjects = [];
    if (Array.isArray(subjectIds) && subjectIds.length > 0) {
      subjects = await Subject.find({ _id: { $in: subjectIds }, isActive: true })
        .select("_id name code")
        .lean();
    }

    const user = await User.findById(userId).select("-password -refreshToken").lean();
    const sessionUser = await resolveUserSessionState(user);

    const changeRequest = await ProfileChangeRequest.create({
      user: userId,
      role: "staff",
      requestType,
      currentSnapshot: {
        employeeId: sessionUser?.profile?.employeeId || "",
        departmentId: sessionUser?.profile?.department?._id
          ? String(sessionUser.profile.department._id)
          : null,
        departmentName: sessionUser?.profile?.department?.name || "",
      },
      requestedChanges: {
        departmentId: department ? String(department._id) : null,
        departmentName: department?.name || "",
        subjectIds: subjects.map((s) => String(s._id)),
        subjectNames: subjects.map((s) => `${s.code} - ${s.name}`),
      },
      reason: String(reason || "").trim().slice(0, 500),
      status: "PENDING",
    });

    await createAuditEntry({
      actor: userId,
      action: "FACULTY_CHANGE_REQUEST_CREATED",
      entityType: "ProfileChangeRequest",
      entityId: changeRequest._id,
      metadata: { requestType },
    });

    return res.status(201).json({
      success: true,
      message: "Assignment change request submitted for administrator review",
      changeRequest,
    });
  } catch (error) {
    console.error("Faculty change request error:", error);
    return res.status(500).json({ success: false, message: "Failed to submit change request" });
  }
};
