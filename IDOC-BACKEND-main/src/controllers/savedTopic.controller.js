const LearningActivity = require("../models/LearningActivity");

const createLearningActivity = async (req, res) => {
  try {
    const studentId = req.user.id;

    const {
      subjectId,
      topicId,
      type,
      metadata,
    } = req.body;

    const activity =
      await LearningActivity.create({
        studentId,
        subjectId,
        topicId,
        type,
        metadata,
      });

    res.status(201).json({
      success: true,
      activity,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to record learning activity",
    });
  }
};

module.exports = {
  createLearningActivity,
};