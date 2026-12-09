const {
  extractDocumentText,
} = require("../services/syllabus/documentExtractor");

const {
  detectStructure,
} = require("../services/syllabus/structureDetector");
const {
  validateStructure,
  buildRepairContext,
} = require("../services/syllabus/structureValidator");

const {
  repairSyllabusStructure,
} = require("../services/syllabus/syllabusRepair.service");
const Syllabus = require("../models/Syllabus");
const Subject = require("../models/Subject");
const { ensureValidObjectId } = require("../utils/validateObjectId");


const getSyllabusBySubject = async (req, res) => {
  try {
    const { subjectId } = req.params;

    if (!ensureValidObjectId(subjectId, res, "subject ID")) {
      return;
    }

    const syllabus = await Syllabus.findOne({
      subject: subjectId,
      status: "approved",
    }).lean();

    if (!syllabus) {
      return res.status(404).json({
        success: false,
        message: "Approved syllabus not found for this subject",
      });
    }

    return res.status(200).json({
      success: true,
      syllabus,
    });
  } catch (error) {
    console.error("Get syllabus by subject error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch syllabus",
    });
  }
};


const saveSyllabus = async (req, res) => {
  try {
    const {
      subjectId,
      structure,
      originalFileName,
    } = req.body;

    if (!ensureValidObjectId(subjectId, res, "subject ID")) {
      return;
    }

    if (
      !structure ||
      !Array.isArray(structure.sections)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid syllabus structure is required",
      });
    }

    const subject = await Subject.findById(subjectId);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    const syllabus = await Syllabus.findOneAndUpdate(
      { subject: subjectId },
      {
        subject: subjectId,

        units: structure.sections.map((section) => ({
          identifier: section.identifier,
          number: section.number,
          title: section.title,
          hours: section.hours ?? null,

          topics: (section.topics || []).map((topic) => ({
            title: topic.title,
            subtopics: (topic.subtopics || []).map(
              (subtopic) => ({
                title: subtopic,
              })
            ),
          })),
        })),

        originalFileName:
          originalFileName || null,

        status: "approved",
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Syllabus approved and saved",
      syllabus,
    });
  } catch (error) {
    console.error(
      "Save syllabus error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to save syllabus",
    });
  }
};

const uploadSyllabus = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Syllabus file is required",
      });
    }

    const extracted = await extractDocumentText(
      req.file
    );

    const structure = detectStructure(
      extracted.text
    );

    return res.status(200).json({
      success: true,

      file: {
        name: extracted.filename,
        type: extracted.type,
        pages: extracted.pages,
      },

      structure,
    });
  } catch (error) {
    console.error(
      "Syllabus extraction error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to process syllabus",
    });
  }
};

const validateSyllabus = async (req, res) => {
  try {
    const {
      structure,
      result,
    } = req.body;

    if (!structure) {
      return res.status(400).json({
        success: false,
        message: "Original structure is required",
      });
    }

    if (!result) {
      return res.status(400).json({
        success: false,
        message: "Analyzed result is required",
      });
    }

    const validation = validateStructure(
      structure,
      result
    );

    return res.json({
      success: true,
      validation,
    });

  } catch (error) {
    console.error(
      "Syllabus validation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to validate syllabus",
    });
  }
};

function mergeRepairedStructure(
  originalResult,
  repairedResult
) {
  const merged = JSON.parse(
    JSON.stringify(originalResult)
  );

  for (
    const repairedUnit of
    repairedResult?.units || []
  ) {
    const existingUnit =
      merged.units.find(
        (unit) =>
          unit.unit?.number ===
            repairedUnit.unit?.number ||
          unit.unit?.identifier ===
            repairedUnit.unit?.identifier
      );

    if (!existingUnit) {
      merged.units.push(repairedUnit);
      continue;
    }

    for (
      const repairedTopic of
      repairedUnit.topics || []
    ) {
      const existingTopic =
        existingUnit.topics.find(
          (topic) =>
            topic.title.toLowerCase() ===
            repairedTopic.title.toLowerCase()
        );

      if (!existingTopic) {
        existingUnit.topics.push(
          repairedTopic
        );
        continue;
      }

      for (
        const subtopic of
        repairedTopic.subtopics || []
      ) {
        const exists =
          existingTopic.subtopics.some(
            (item) =>
              item.toLowerCase() ===
              subtopic.toLowerCase()
          );

        if (!exists) {
          existingTopic.subtopics.push(
            subtopic
          );
        }
      }
    }
  }

  return merged;
}

const repairSyllabus = async (req, res) => {
  try {
    const {
      structure,
      result,
    } = req.body;

    if (!structure) {
      return res.status(400).json({
        success: false,
        message: "Original structure is required",
      });
    }

    if (!result) {
      return res.status(400).json({
        success: false,
        message: "Analyzed result is required",
      });
    }

    // First validate the existing AI result.
    const validation = validateStructure(
      structure,
      result
    );

    // Nothing to repair.
    if (validation.valid) {
      return res.json({
        success: true,
        repaired: false,
        result,
        validation,
      });
    }

    // Build a restricted context.
    const repairContext =
      buildRepairContext(
        structure,
        result,
        validation
      );

    // Ask Ollama to repair only missing information.
    const repaired =
      await repairSyllabusStructure(
        repairContext
      );

    // Merge repaired content with original AI result.
    const mergedResult =
      mergeRepairedStructure(
        result,
        repaired
      );

    // IMPORTANT:
    // Validate again after repair.
    const finalValidation =
      validateStructure(
        structure,
        mergedResult
      );

    return res.json({
      success: true,
      repaired: true,
      result: mergedResult,
      validation: finalValidation,
    });

  } catch (error) {
    console.error(
      "Syllabus repair error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to repair syllabus",
    });
  }
};

module.exports = {

  uploadSyllabus,
  validateSyllabus,
  repairSyllabus,
  saveSyllabus,
  getSyllabusBySubject
};