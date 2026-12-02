const mongoose = require("mongoose");

const learningActivitySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
      index: true,
    },

    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Topic",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "lesson",
        "note",
        "video",
        "quiz",
        "practice",
        "revision",
        "ai_session",
      ],
      required: true,
    },

    metadata: {
      durationSeconds: Number,
      score: Number,
      questionsAttempted: Number,
      questionsCorrect: Number,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "LearningActivity",
  learningActivitySchema
);