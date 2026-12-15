const mongoose = require("mongoose");

const studentProfileSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    rollNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
    },

    section: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    academicYear: {
      type: String,
      trim: true,
      default: "",
    },

    admissionYear: {
      type: Number,
      default: null,
    },

    year: {
      type: Number,
      default: 1,
      min: 1,
    },

    semester: {
      type: Number,
      default: 1,
      min: 1,
    },

    enrollmentStatus: {
      type: String,
      enum: ["INCOMPLETE", "PENDING_APPROVAL", "APPROVED", "REJECTED"],
      default: "INCOMPLETE",
      index: true,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },

    enrollmentHistory: {
      type: [
        {
          rollNumber: { type: String, default: null },
          course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
          class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
          academicYear: { type: String, default: "" },
          year: { type: Number, default: 1 },
          semester: { type: Number, default: 1 },
          section: { type: String, default: null },
          changedAt: { type: Date, default: Date.now },
          changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
          reason: { type: String, default: "" },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

studentProfileSchema.index(
  { rollNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      rollNumber: { $type: "string", $gt: "" },
    },
  }
);
studentProfileSchema.index({ class: 1, enrollmentStatus: 1 });
studentProfileSchema.index({ course: 1, academicYear: 1 });

module.exports = mongoose.model("StudentProfile", studentProfileSchema);
