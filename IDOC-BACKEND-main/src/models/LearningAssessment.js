const mongoose = require("mongoose");

const learningAssessmentSchema = new mongoose.Schema(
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
            type: String,
            required: true,
            index: true,
        },

        subtopicId: {
            type: String,
            default: null,
            index: true
        },

        type: {
            type: String,
            enum: [
                "completion_recall",
                "revision_recall",
                "practice",
                "quiz",
            ],
            required: true,
            index: true,
        },

        question: {
            type: String,
            required: true,
            trim: true,
        },

        options: {
            type: [String],
            default: [],
        },

        correctAnswer: {
            type: Number,
            required: true,
        },

        studentAnswer: {
            type: Number,
            default: null,
        },

        isCorrect: {
            type: Boolean,
            default: null,
        },

        score: {
            type: Number,
            default: null,
            min: 0,
            max: 100,
        },

        explanation: {
            type: String,
            default: "",
        },

        answeredAt: {
            type: Date,
            default: null,
        },

        source: {
            type: String,
            default: "ai",
        },
    },
    {
        timestamps: true,
    }
);

learningAssessmentSchema.index({
    studentId: 1,
    topicId: 1,
    createdAt: -1,
});


module.exports = mongoose.model(
    "LearningAssessment",
    learningAssessmentSchema
);