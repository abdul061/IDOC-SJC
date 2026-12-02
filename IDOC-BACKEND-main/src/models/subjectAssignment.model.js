const mongoose = require("mongoose");

const subjectAssignmentSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate active assignments
subjectAssignmentSchema.index(
  { subject: 1, staff: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "SubjectAssignment",
  subjectAssignmentSchema
);