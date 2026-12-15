const mongoose = require("mongoose");

const hodProfileSchema = new mongoose.Schema(
  {
    hod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    employeeId: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    designation: {
      type: String,
      trim: true,
      default: "Head of Department",
    },

    departmentAssignmentStatus: {
      type: String,
      enum: ["INCOMPLETE", "PENDING_APPROVAL", "APPROVED", "REJECTED"],
      default: "PENDING_APPROVAL",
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
  },
  { timestamps: true }
);

hodProfileSchema.index(
  { employeeId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      employeeId: { $type: "string", $gt: "" },
    },
  }
);

module.exports = mongoose.model("HodProfile", hodProfileSchema);
