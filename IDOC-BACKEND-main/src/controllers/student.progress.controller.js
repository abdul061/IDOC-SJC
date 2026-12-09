const mongoose = require("mongoose");

const TopicProgress = require("../models/TopicProgress");
const Topic = require("../models/Topic");
const Subject = require("../models/Subject");
const StudentProgress = require("../models/StudentProgress");

// GET /api/student/progress
const getStudentProgress = async (req, res) => {
  try {
    const studentId = req.user.id;

    const progress = await TopicProgress.find({ studentId }).lean();

    return res.status(200).json({
      success: true,
      progress,
    });
  } catch (error) {
    console.error("Get student progress error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get student progress",
    });
  }
};


// POST /api/student/progress/topics/:topicId/complete
const completeTopic = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { topicId } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic ID",
      });
    }

    // Find topic
    const topic = await Topic.findById(topicId);

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    // Find subject
    const subject = await Subject.findById(topic.subject);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    // Find or create progress record
    let progress = await StudentProgress.findOne({
      student: studentId,
      subject: topic.subject,
    });

    if (!progress) {
      progress = new StudentProgress({
        student: studentId,
        subject: topic.subject,
        completedTopics: [],
      });
    }

    // Don't add duplicate topic
    const alreadyCompleted = progress.completedTopics.some(
      (id) => id.toString() === topicId
    );

    if (!alreadyCompleted) {
      progress.completedTopics.push(topicId);
      await progress.save();
    }

    return res.status(200).json({
      success: true,
      message: alreadyCompleted
        ? "Topic already completed"
        : "Topic marked as completed",
      progress,
    });
  } catch (error) {
    console.error("Complete topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to complete topic",
    });
  }
};


module.exports = {
  getStudentProgress,
  completeTopic,
};