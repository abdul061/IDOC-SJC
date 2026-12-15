const mongoose = require("mongoose");

const profileChangeRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["student", "staff", "hod"],
      required: true,
    },
    requestType: {
      type: String,
      enum: [
        "CLASS_CHANGE",
        "COURSE_CHANGE",
        "ACADEMIC_YEAR_CORRECTION",
        "ROLL_NUMBER_CHANGE",
        "SECTION_CHANGE",
        "PERSONAL_INFO_CHANGE",
        "DEPARTMENT_CHANGE",
        "SUBJECT_ASSIGNMENT_CHANGE",
      ],
      required: true,
    },
    currentSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    requestedChanges: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

profileChangeRequestSchema.index({ user: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("ProfileChangeRequest", profileChangeRequestSchema);
