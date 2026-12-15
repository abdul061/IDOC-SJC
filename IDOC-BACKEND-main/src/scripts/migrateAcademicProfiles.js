require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const FacultyProfile = require("../models/FacultyProfile");
const HodProfile = require("../models/HodProfile");
const StaffDepartment = require("../models/StaffDepartment");
const HODDepartment = require("../models/HODDepartment");
const SubjectAssignment = require("../models/subjectAssignment.model");
const Class = require("../models/Class");

async function migrateProfiles({ closeConnection = true } = {}) {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not configured");
  }

  const alreadyConnected = mongoose.connection.readyState === 1;
  if (!alreadyConnected) {
    await mongoose.connect(mongoUri);
  }

  const summary = {
    totalUsers: 0,
    adminsUpdated: 0,
    studentsApproved: 0,
    studentsMarkedIncomplete: 0,
    facultyApproved: 0,
    facultyMarkedIncomplete: 0,
    hodsApproved: 0,
    hodsMarkedIncomplete: 0,
    duplicateRollNumbersFound: 0,
  };

  try {
    // Detect duplicate roll numbers in existing records without silently overwriting
    const dupRolls = await StudentProfile.aggregate([
      { $match: { rollNumber: { $type: "string", $gt: "" } } },
      { $group: { _id: "$rollNumber", count: { $sum: 1 }, ids: { $push: "$_id" } } },
      { $match: { count: { $gt: 1 } } },
    ]);
    summary.duplicateRollNumbersFound = dupRolls.length;

    const users = await User.find().lean();
    summary.totalUsers = users.length;

    for (const user of users) {
      if (user.role === "admin") {
        if (user.onboardingStatus !== "APPROVED" || !user.profileCompleted) {
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "APPROVED", profileCompleted: true } }
          );
          summary.adminsUpdated += 1;
        }
        continue;
      }

      if (user.role === "student") {
        const profile = await StudentProfile.findOne({ student: user._id }).lean();
        if (!profile) {
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "INCOMPLETE", profileCompleted: false } }
          );
          summary.studentsMarkedIncomplete += 1;
          continue;
        }

        const updates = {};
        // Backfill course/academicYear from linked Class if missing, without overwriting valid fields
        if (profile.class && (!profile.course || !profile.academicYear)) {
          const klass = await Class.findById(profile.class).select("course academicYear year semester section").lean();
          if (klass) {
            if (!profile.course && klass.course) updates.course = klass.course;
            if (!profile.department && klass.course) updates.department = klass.course;
            if (!profile.academicYear && klass.academicYear) updates.academicYear = klass.academicYear;
          }
        }

        const effectiveCourse = updates.course || profile.course;
        const effectiveAcademicYear = updates.academicYear || profile.academicYear;

        const isComplete = Boolean(
          profile.rollNumber && profile.class && effectiveCourse && effectiveAcademicYear
        );

        if (isComplete && profile.enrollmentStatus !== "PENDING_APPROVAL" && profile.enrollmentStatus !== "REJECTED") {
          updates.enrollmentStatus = "APPROVED";
          await StudentProfile.updateOne({ _id: profile._id }, { $set: updates });
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "APPROVED", profileCompleted: true } }
          );
          summary.studentsApproved += 1;
        } else {
          const targetStatus =
            profile.enrollmentStatus === "PENDING_APPROVAL" || profile.enrollmentStatus === "REJECTED"
              ? profile.enrollmentStatus
              : "INCOMPLETE";
          updates.enrollmentStatus = targetStatus;
          await StudentProfile.updateOne({ _id: profile._id }, { $set: updates });
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: targetStatus, profileCompleted: false } }
          );
          summary.studentsMarkedIncomplete += 1;
        }
        continue;
      }

      if (user.role === "staff") {
        const [facProfile, staffDepts, subjAssigns] = await Promise.all([
          FacultyProfile.findOne({ faculty: user._id }),
          StaffDepartment.find({ staff: user._id }).lean(),
          SubjectAssignment.find({ staff: user._id, isActive: true }).lean(),
        ]);

        if (facProfile) {
          const isComplete =
            facProfile.facultyStatus === "APPROVED" &&
            Boolean(facProfile.employeeId) &&
            Boolean(facProfile.department || staffDepts.length > 0);
          const status =
            facProfile.facultyStatus === "PENDING_APPROVAL" || facProfile.facultyStatus === "REJECTED"
              ? facProfile.facultyStatus
              : isComplete
                ? "APPROVED"
                : "INCOMPLETE";

          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: status, profileCompleted: status === "APPROVED" } }
          );
          if (status === "APPROVED") summary.facultyApproved += 1;
          else summary.facultyMarkedIncomplete += 1;
        } else if (staffDepts.length > 0 && subjAssigns.length > 0) {
          // Preserve existing valid faculty assignments
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "APPROVED", profileCompleted: true } }
          );
          summary.facultyApproved += 1;
        } else {
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "INCOMPLETE", profileCompleted: false } }
          );
          summary.facultyMarkedIncomplete += 1;
        }
        continue;
      }

      if (user.role === "hod") {
        const [hodProfile, hodDepts] = await Promise.all([
          HodProfile.findOne({ hod: user._id }),
          HODDepartment.find({ hod: user._id }).lean(),
        ]);

        if (hodProfile) {
          const isComplete =
            hodProfile.departmentAssignmentStatus === "APPROVED" &&
            Boolean(hodProfile.department || hodDepts.length > 0);
          const status =
            hodProfile.departmentAssignmentStatus === "PENDING_APPROVAL" ||
            hodProfile.departmentAssignmentStatus === "REJECTED"
              ? hodProfile.departmentAssignmentStatus
              : isComplete
                ? "APPROVED"
                : "INCOMPLETE";

          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: status, profileCompleted: status === "APPROVED" } }
          );
          if (status === "APPROVED") summary.hodsApproved += 1;
          else summary.hodsMarkedIncomplete += 1;
        } else if (hodDepts.length > 0) {
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "APPROVED", profileCompleted: true } }
          );
          summary.hodsApproved += 1;
        } else {
          await User.updateOne(
            { _id: user._id },
            { $set: { onboardingStatus: "INCOMPLETE", profileCompleted: false } }
          );
          summary.hodsMarkedIncomplete += 1;
        }
      }
    }

    return summary;
  } finally {
    if (closeConnection && !alreadyConnected) {
      await mongoose.disconnect();
    }
  }
}

if (require.main === module) {
  migrateProfiles({ closeConnection: true })
    .then((summary) => {
      console.log("Migration summary:", JSON.stringify(summary, null, 2));
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}

module.exports = { migrateProfiles };
