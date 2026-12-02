const mongoose = require("mongoose");

/*
|--------------------------------------------------------------------------
| AI analysis schemas
|--------------------------------------------------------------------------
*/

const analysisSubtopicSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: [
                "covered",
                "partial",
                "missing",
            ],
            required: true,
        },

        confidence: {
            type: Number,
            default: 0,
        },

        // Definition / explanation found
        // in the uploaded teaching notes
        content: {
            type: String,
            default: "",
        },

        reason: {
            type: String,
            default: "",
        },
    },
    {
        _id: false,
    }
);


const analysisTopicSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },

        subtopics: {
            type: [analysisSubtopicSchema],
            default: [],
        },
    },
    {
        _id: false,
    }
);


const analysisUnitSchema = new mongoose.Schema(
    {
        number: {
            type: Number,
            required: true,
        },

        identifier: {
            type: String,
            default: "",
        },

        title: {
            type: String,
            default: "",
        },

        topics: {
            type: [analysisTopicSchema],
            default: [],
        },
    },
    {
        _id: false,
    }
);


const outsideSyllabusSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },

        content: {
            type: String,
            default: "",
        },

        confidence: {
            type: Number,
            default: 0,
        },

        reason: {
            type: String,
            default: "",
        },
    },
    {
        _id: false,
    }
);


/*
|--------------------------------------------------------------------------
| Teaching Note
|--------------------------------------------------------------------------
*/

const teachingNoteSchema = new mongoose.Schema(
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

        syllabus: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Syllabus",
            required: true,
        },
        unitNumber: {
        type: [Number],
            required: true,
        },
        originalFileName: {
            type: String,
            required: true,
        },

        mimeType: {
            type: String,
            required: true,
        },

        /*
        |--------------------------------------------------------------------------
        | Actual uploaded file
        |--------------------------------------------------------------------------
        */

        filePath: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            enum: [
                "uploaded",
                "processing",
                "analyzed",
                "failed",
            ],
            default: "uploaded",
        },

        /*
        |--------------------------------------------------------------------------
        | Extracted document text
        |--------------------------------------------------------------------------
        */

        extractedText: {
            type: String,
            default: "",
        },

        /*
        |--------------------------------------------------------------------------
        | AI syllabus analysis
        |--------------------------------------------------------------------------
        */

        analysis: {
            total: {
                type: Number,
                default: 0,
            },

            covered: {
                type: Number,
                default: 0,
            },

            partial: {
                type: Number,
                default: 0,
            },

            missing: {
                type: Number,
                default: 0,
            },

            coveragePercentage: {
                type: Number,
                default: 0,
            },

            units: {
                type: [analysisUnitSchema],
                default: [],
            },

            outsideSyllabus: {
                type: [outsideSyllabusSchema],
                default: [],
            },
        },
    },
    {
        timestamps: true,
    }
);


module.exports = mongoose.model(
    "TeachingNote",
    teachingNoteSchema
);