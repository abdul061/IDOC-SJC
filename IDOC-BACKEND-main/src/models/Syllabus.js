const mongoose = require("mongoose");

const subtopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    subtopics: {
      type: [subtopicSchema],
      default: [],
    },
  },
  { _id: false }
);

const unitSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
    },

    number: {
      type: Number,
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    hours: {
      type: Number,
      default: null,
    },

    topics: {
      type: [topicSchema],
      default: [],
    },
  },
  { _id: false }
);

const syllabusSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
      unique: true,
    },

    units: {
      type: [unitSchema],
      required: true,
    },

    originalFileName: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["draft", "approved"],
      default: "approved",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Syllabus",
  syllabusSchema
);