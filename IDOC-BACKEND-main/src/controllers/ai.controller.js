const { ensureValidObjectId } = require("../utils/validateObjectId");
const subjectPermission = require("../services/subjectPermission.service");
const Topic = require("../models/Topic");
const Subject = require("../models/Subject");
const Content = require("../models/Content");

const {
  generateAIContent,
} = require("../services/ai.service");
const {
  generateAIExplanation,
} = require("../services/ai/openrouter.service");
const {
  generateTeachingPlan,
} = require("../services/ai/teachingPlan.service");

const createTeachingPlan = async (req, res) => {
  try {
    const {
      subject,
      topic,
      duration,
      level,
      context,
    } = req.body;

    if (!subject || !topic) {
      return res.status(400).json({
        success: false,
        message: "Subject and topic are required",
      });
    }

    const plan = await generateTeachingPlan({
      subject,
      topic,
      duration: Number(duration) || 50,
      level: level || "Intermediate",
      context: context || "",
    });

    return res.status(200).json({
      success: true,
      plan,
    });
  } catch (error) {
    console.error("Teaching plan generation error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to generate teaching plan",
    });
  }
};


const generateContent = async (req, res) => {
  try {
    const {
      topicId,
      contentType = "notes",
    } = req.body;

    if (!topicId) {
      return res.status(400).json({
        success: false,
        message: "Topic ID is required",
      });
    }

    const topic = await Topic.findById(topicId);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    const subject = await Subject.findById(
      topic.subject
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    const generated = await generateAIContent({
      topicTitle: topic.title,
      subjectName: subject.name,
      contentType,
    });

    const content = await Content.create({
      topic: topic._id,
      title: generated.title,
      type: contentType,
      content: generated.content,
      isAiGenerated: true,
      createdBy: req.user.id,
      isPublished: false,
    });

    return res.status(201).json({
      success: true,
      message: "AI content generated successfully",
      content,
    });
  } catch (error) {
    console.error("AI generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI content",
    });
  }
};


const generateTopicExplanation = async (req, res) => {
  try {
    const {
      subjectId,
      unitTitle,
      mainTopicTitle,
      subtopicTitle,
      subtopicContent,
      teacherContent,
    } = req.body;

    if (
      !subjectId ||
      !mainTopicTitle ||
      !subtopicTitle
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Subject, main topic and subtopic are required",
      });
    }

    if (!ensureValidObjectId(subjectId, res, "subject ID")) {
      return;
    }

    if (
      req.user?.role === "student" &&
      !(await subjectPermission.canViewSubject(req.user, subjectId))
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this subject",
      });
    }

    const explanation =
      await generateAIExplanation({
        unitTitle,
        mainTopicTitle,
        subtopicTitle,
        subtopicContent,
        teacherContent,
      });

    return res.status(200).json({
      success: true,
      explanation,
    });

  } catch (error) {
    console.error(
      "Generate topic explanation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to generate AI explanation",
    });
  }
};
module.exports = {
  generateContent,
  createTeachingPlan,
  generateTopicExplanation
};