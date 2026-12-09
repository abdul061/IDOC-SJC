
const { ensureValidObjectId } = require("../utils/validateObjectId");
const subjectPermission = require("../services/subjectPermission.service");
const TeachingNote = require("../models/teachingNote.model");
const Subject = require("../models/Subject");
const Syllabus = require("../models/Syllabus");
const fs = require("fs");
const {
    analyzeTeachingContentAgainstSyllabus,
} = require("../services/teachingContent/contentMatcher.service");

const {
    extractDocumentText,
} = require("../services/syllabus/documentExtractor");


const analyzeTeachingContent = async (req, res) => {
    try {
        const {
            subjectId,
            unitNumbers,
        } = req.body || {};

        /*
        |--------------------------------------------------------------------------
        | Validate request
        |--------------------------------------------------------------------------
        */

        if (!subjectId) {
            return res.status(400).json({
                success: false,
                message: "Subject ID is required",
            });
        }

        if (!unitNumbers) {
            return res.status(400).json({
                success: false,
                message: "At least one unit is required",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Teaching notes file is required",
            });
        }

        if (!req.user?.id) {
            return res.status(401).json({
                success: false,
                message:
                    "Authenticated staff user not found",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Parse selected units
        |--------------------------------------------------------------------------
        */

        let selectedUnitNumbers;

        try {
            selectedUnitNumbers =
                JSON.parse(unitNumbers);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: "Invalid unit selection",
            });
        }

        if (
            !Array.isArray(selectedUnitNumbers) ||
            selectedUnitNumbers.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Select at least one unit",
            });
        }

        selectedUnitNumbers =
            selectedUnitNumbers
                .map(Number)
                .filter(Number.isInteger);

        if (
            selectedUnitNumbers.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Invalid unit numbers",
            });
        }

        console.log(
            "Selected unit numbers:",
            selectedUnitNumbers
        );

        /*
        |--------------------------------------------------------------------------
        | Get subject
        |--------------------------------------------------------------------------
        */

        const subject =
            await Subject.findById(
                subjectId
            ).lean();

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Get approved syllabus
        |--------------------------------------------------------------------------
        */

        const syllabus =
            await Syllabus.findOne({
                subject: subjectId,
                status: "approved",
            }).lean();

        if (!syllabus) {
            return res.status(404).json({
                success: false,
                message:
                    "Approved syllabus not found for this subject",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | Find ONLY selected units
        |--------------------------------------------------------------------------
        */

        const selectedUnits =
            syllabus.units.filter((unit) =>
                selectedUnitNumbers.includes(
                    Number(unit.number)
                )
            );

        if (
            selectedUnits.length !==
            selectedUnitNumbers.length
        ) {
            return res.status(404).json({
                success: false,
                message:
                    "One or more selected units were not found in the syllabus",
            });
        }

        console.log(
            "Selected units:",
            selectedUnits.map(
                (unit) =>
                    `${unit.number} - ${unit.title}`
            )
        );

        /*
        |--------------------------------------------------------------------------
        | Extract teaching notes
        |--------------------------------------------------------------------------
        */

        console.log(
            "Extracting teaching notes..."
        );

        const extracted =
            await extractDocumentText(
                req.file
            );

        if (!extracted?.text?.trim()) {
            return res.status(400).json({
                success: false,
                message:
                    "No readable text was found in the uploaded file",
            });
        }

        /*
        |--------------------------------------------------------------------------
        | IMPORTANT
        |
        | Send ONLY selected units to AI
        |--------------------------------------------------------------------------
        */

        const selectedSyllabus = {
            ...syllabus,

            units: selectedUnits,
        };

        console.log(
            "Units being sent to AI:",
            selectedSyllabus.units.map(
                (unit) => unit.number
            )
        );

        /*
        |--------------------------------------------------------------------------
        | AI ANALYSIS
        |--------------------------------------------------------------------------
        */

        console.log(
            `Starting OpenRouter / MiniMax analysis for units: ${selectedUnitNumbers.join(", ")}...`
        );

        const analysis =
            await analyzeTeachingContentAgainstSyllabus({
                syllabus:
                    selectedSyllabus,

                extractedText:
                    extracted.text,

                unitNumbers:
                    selectedUnitNumbers,
            });

        console.log(
            "Syllabus analysis completed."
        );

        /*
        |--------------------------------------------------------------------------
        | RESPONSE ONLY
        |
        | DO NOT SAVE HERE
        |--------------------------------------------------------------------------
        */

        return res.status(200).json({
            success: true,

            message:
                `Units ${selectedUnitNumbers.join(", ")} analyzed successfully`,
            unitNumbers: selectedUnitNumbers,
            originalFileName:
                extracted.filename ||
                req.file.originalname,

            mimeType:
                req.file.mimetype,

            subject,

            syllabus:
                selectedSyllabus,

            extractedText:
                extracted.text,

            analysis,
        });

    } catch (error) {
        console.error(
            "Teaching content analysis error:",
            error
        );

        return res.status(500).json({
            success: false,

            message:
                error.message ||
                "Failed to analyze teaching content",
        });
    }
};

const saveTeachingContent = async (req, res) => {
    try {
        console.log("========== SAVE TEACHING CONTENT ==========");

        console.log("BODY:", req.body);
        console.log("FILE:", req.file);

        // -----------------------------
        // Validate uploaded file
        // -----------------------------

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Teaching PDF file is required",
            });
        }

        const {
            subjectId,
            syllabusId,
            unitNumbers,
            extractedText,
            analysis,
        } = req.body;

        // -----------------------------
        // Parse unit numbers
        // -----------------------------

        let selectedUnitNumbers;

        try {
            selectedUnitNumbers =
                typeof unitNumbers === "string"
                    ? JSON.parse(unitNumbers)
                    : unitNumbers;
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid unit numbers",
            });
        }

        // -----------------------------
        // Validate units
        // -----------------------------

        if (
            !Array.isArray(selectedUnitNumbers) ||
            selectedUnitNumbers.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one unit is required",
            });
        }

        // -----------------------------
        // Validate subject
        // -----------------------------

        if (!subjectId) {
            return res.status(400).json({
                success: false,
                message: "Subject ID is required",
            });
        }

        // -----------------------------
        // Validate syllabus
        // -----------------------------

        if (!syllabusId) {
            return res.status(400).json({
                success: false,
                message: "Syllabus ID is required",
            });
        }

        // -----------------------------
        // Validate analysis
        // -----------------------------

        if (!analysis) {
            return res.status(400).json({
                success: false,
                message: "Analysis is required",
            });
        }

        // -----------------------------
        // Check subject
        // -----------------------------

        const subject =
            await Subject.findById(subjectId).lean();

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found",
            });
        }

        // -----------------------------
        // Check syllabus
        // -----------------------------

        const syllabus =
            await Syllabus.findOne({
                _id: syllabusId,
                subject: subjectId,
                status: "approved",
            }).lean();

        if (!syllabus) {
            return res.status(404).json({
                success: false,
                message: "Approved syllabus not found",
            });
        }

        // -----------------------------
        // Create teaching note
        // -----------------------------

        const teachingNote =
            await TeachingNote.create({
                staff: req.user.id,

                subject: subjectId,

                syllabus: syllabusId,

                unitNumbers:
                    selectedUnitNumbers,

                // IMPORTANT:
                // These come from Multer
                originalFileName:
                    req.file.originalname,

                mimeType:
                    req.file.mimetype,

                filePath:
                    req.file.path,

                status: "analyzed",

                extractedText:
                    extractedText || "",

                analysis,
            });

        console.log(
            "TEACHING NOTE CREATED:",
            teachingNote._id
        );

        console.log(
            "FILE SAVED AT:",
            req.file.path
        );

        console.log(
            "=========================================="
        );

        return res.status(201).json({
            success: true,

            message:
                "Teaching content saved successfully",

            note: teachingNote,
        });

    } catch (error) {
        console.error(
            "Save teaching content error:",
            error
        );

        return res.status(500).json({
            success: false,

            message:
                error.message ||
                "Failed to save teaching content",
        });
    }
};

const getTeachingContent = async (req, res) => {
    try {
        const { subjectId } = req.query;

        if (!subjectId) {
            return res.status(400).json({
                success: false,
                message: "Subject ID is required",
            });
        }

        // Your auth middleware may provide either `id` or `_id`
        const staffId =
            req.user?.id ||
            req.user?._id;

        if (!staffId) {
            return res.status(401).json({
                success: false,
                message: "Authenticated staff user not found",
            });
        }

        console.log("GET TEACHING CONTENT");
        console.log("staffId:", String(staffId));
        console.log("subjectId:", String(subjectId));

        const notes = await TeachingNote.find({
            staff: staffId,
            subject: subjectId,
        })
            .populate("subject", "name code")
            .sort({ createdAt: -1 })
            .lean();

        console.log(
            "FOUND TEACHING NOTES:",
            notes.length
        );

        return res.status(200).json({
            success: true,
            content: notes,
        });

    } catch (error) {
        console.error(
            "Get teaching content error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                error.message ||
                "Failed to fetch teaching content",
        });
    }
};
const getStudentTeachingContent = async (req, res) => {
  try {
    const { subjectId } = req.query;

    if (!ensureValidObjectId(subjectId, res, "subject ID")) {
      return;
    }

    if (req.user?.role === "student" && !(await subjectPermission.canViewSubject(req.user, subjectId))) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this subject",
      });
    }

    const teachingNotes = await TeachingNote.find({
      subject: subjectId,
      status: "analyzed",
    })
      .populate("subject", "name code semester year")
      .populate("staff", "name email")
      .sort({ createdAt: -1 })
      .lean();

    console.log(
      "STUDENT TEACHING NOTES:",
      teachingNotes.length
    );

    return res.status(200).json({
      success: true,
      notes: teachingNotes,
    });
  } catch (error) {
    console.error(
      "Get student teaching content error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teaching content",
    });
  }
};
const downloadTeachingNote = async (req, res) => {
  try {
    const { id } = req.params;
    if (!ensureValidObjectId(id, res, "teaching note ID")) return;

    console.log("DOWNLOAD REQUEST ID:", id);

    const note = await TeachingNote.findById(id).lean();

    if (!note) {
      console.log("NOTE NOT FOUND");
      return res.status(404).json({
        success: false,
        message: "Teaching note not found",
      });
    }

    if (
      note.subject &&
      !(await subjectPermission.canViewSubject(req.user, note.subject))
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this teaching note",
      });
    }

    console.log("NOTE FOUND:", {
      id: note._id,
      filePath: note.filePath,
      fileName: note.originalFileName,
    });

    if (!note.filePath) {
      return res.status(404).json({
        success: false,
        message: "Teaching note file path not found",
      });
    }

    if (!fs.existsSync(note.filePath)) {
      console.error(
        "FILE DOES NOT EXIST:",
        note.filePath
      );

      return res.status(404).json({
        success: false,
        message: "Teaching note file does not exist",
      });
    }

    return res.download(
      note.filePath,
      note.originalFileName || "teaching-note.pdf",
      (error) => {
        if (error) {
          console.error(
            "RES DOWNLOAD ERROR:",
            error
          );

          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: "Failed to download teaching note",
            });
          }
        }
      }
    );
  } catch (error) {
    console.error(
      "DOWNLOAD CONTROLLER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to download teaching note",
    });
  }
};

module.exports = {
    analyzeTeachingContent,
    saveTeachingContent,
    getTeachingContent,
    getStudentTeachingContent,
    downloadTeachingNote
};