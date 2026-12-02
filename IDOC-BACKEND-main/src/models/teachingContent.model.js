const mongoose = require("mongoose");

const subtopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    content: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "covered",
        "partial",
        "additional",
        "missing",
      ],
      default: "covered",
    },

    sourcePages: {
      type: [Number],
      default: [],
    },

    confidence: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const topicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    syllabusTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "covered",
        "partial",
        "additional",
      ],
      default: "covered",
    },

    content: {
      type: String,
      default: "",
    },

    subtopics: {
      type: [subtopicSchema],
      default: [],
    },
  },
  { _id: true }
);

const unitSchema = new mongoose.Schema(
  {
    identifier: String,

    number: Number,

    title: String,

    topics: {
      type: [topicSchema],
      default: [],
    },
  },
  { _id: false }
);

const teachingContentSchema = new mongoose.Schema(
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

    sourceFileName: {
      type: String,
      default: null,
    },

    sourceType: {
      type: String,
      enum: [
        "manual",
        "uploaded-notes",
        "ai-generated",
      ],
      default: "manual",
    },

    units: {
      type: [unitSchema],
      default: [],
    },

    status: {
      type: String,
      enum: [
        "processing",
        "review",
        "ready",
        "published",
      ],
      default: "processing",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "TeachingContent",
  teachingContentSchema
);