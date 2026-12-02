const mongoose = require("mongoose");

const teachingPlanSchema = new mongoose.Schema(
  {
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    subjectName: {
      type: String,
      required: true,
    },

    unit: {
      type: String,
      required: true,
    },

    topic: {
      type: String,
      required: true,
    },

    subtopic: {
      type: String,
      default: "",
    },

    duration: {
      type: Number,
      required: true,
    },

    level: {
      type: String,
      default: "Intermediate",
    },

    plan: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "TeachingPlan",
  teachingPlanSchema
);