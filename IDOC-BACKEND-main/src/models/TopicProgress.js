const mongoose = require("mongoose");

const topicProgressSchema =
  new mongoose.Schema(
    {
      studentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
      },

      subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
      },

      /*
       * Logical topic ID generated from the syllabus:
       *
       * subjectId-unitNumber-topicIndex
       *
       * Example:
       * 6a8c...74d8-3-0
       */
      topicId: {
        type: String,
        required: true,
        index: true,
      },

      /*
       * Logical subtopic ID:
       *
       * subjectId-unitNumber-topicIndex-subtopicIndex
       *
       * Example:
       * 6a8c...74d8-3-0-0
       */
      subtopicId: {
        type: String,
        default: null,
        index: true,
      },

      completed: {
        type: Boolean,
        default: false,
      },

      completedAt: {
        type: Date,
        default: null,
      },

      lastActivityAt: {
        type: Date,
        default: null,
      },

      lastRecallScore: {
        type: Number,
        default: null,
        min: 0,
        max: 100,
      },

      recallAttempts: {
        type: Number,
        default: 0,
      },

      recallCorrect: {
        type: Number,
        default: 0,
      },

      understanding: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },

      /*
       * Later we can use this for spaced recall.
       */
      retention: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },

      /*
       * Formal quiz score.
       */
      quizScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },

      /*
       * Combined learning health.
       */
      learningHealth: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
    },

    {
      timestamps: true,
    }
  );


/*
 * One student should have only one progress record
 * for a particular subtopic.
 */
topicProgressSchema.index(
  {
    studentId: 1,
    subjectId: 1,
    topicId: 1,
    subtopicId: 1,
  },
  {
    unique: true,
  }
);


module.exports =
  mongoose.model(
    "TopicProgress",
    topicProgressSchema
  );