const TeachingPlan = require("../models/teachingPlan.model");
const Subject = require("../models/Subject");

const saveTeachingPlan = async (req, res) => {
  try {
    const {
      subjectId,
      subjectName,
      unit,
      topic,
      subtopic,
      duration,
      level,
      plan,
    } = req.body;

    if (
      !subjectId ||
      !subjectName ||
      !topic ||
      !plan
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Subject, topic and teaching plan are required",
      });
    }

    const subject = await Subject.findById(
      subjectId
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    const savedPlan = await TeachingPlan.create({
      staff: req.user.id,
      subject: subjectId,
      subjectName,
      unit: unit || "",
      topic,
      subtopic: subtopic || "",
      duration: Number(duration) || 50,
      level: level || "Intermediate",
      plan,
    });

    return res.status(201).json({
      success: true,
      message: "Teaching plan saved successfully",
      teachingPlan: savedPlan,
    });
  } catch (error) {
    console.error(
      "Save teaching plan error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to save teaching plan",
    });
  }
};

const getMyTeachingPlans = async (req, res) => {
  try {
    const plans = await TeachingPlan.find({
      staff: req.user.id,
    })
      .populate("subject", "_id name code")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      teachingPlans: plans,
    });
  } catch (error) {
    console.error(
      "Get teaching plans error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch teaching plans",
    });
  }
};

module.exports = {
  saveTeachingPlan,
  getMyTeachingPlans,
};