const {
  analyzeSyllabus,
} = require("../services/syllabus/syllabusAnalyzer");

async function analyzeExtractedSyllabus(req, res) {
  try {
    const { structure } = req.body;

    if (!structure) {
      return res.status(400).json({
        success: false,
        message: "Syllabus structure is required",
      });
    }

    const result = await analyzeSyllabus(structure);

    return res.status(200).json({
      success: true,
      result,
    });

  } catch (error) {
    console.error(
      "Syllabus AI analysis error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to analyze syllabus",
      error: error.message,
    });
  }
}

module.exports = {
  analyzeExtractedSyllabus,
};