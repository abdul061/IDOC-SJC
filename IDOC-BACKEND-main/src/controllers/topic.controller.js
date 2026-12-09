const { ensureValidObjectId } = require("../utils/validateObjectId");
const Topic = require("../models/Topic");

const createTopic = async (req, res) => {
  try {
    const {
      title,
      subject,
      description,
      order,
    } = req.body;

    if (!title || !subject) {
      return res.status(400).json({
        success: false,
        message: "Title and subject are required",
      });
    }

    const existingTopic = await Topic.findOne({
      title: title.trim(),
      subject,
      isActive: true,
    });

    if (existingTopic) {
      return res.status(409).json({
        success: false,
        message: "Topic already exists for this subject",
      });
    }

    const topic = await Topic.create({
      title,
      subject,
      description,
      order,
    });

    return res.status(201).json({
      success: true,
      message: "Topic created successfully",
      topic,
    });
  } catch (error) {
    console.error("Create topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getTopics = async (req, res) => {
  try {
    const { subjectId, includeOld } = req.query;

    const filter = {};

    if (subjectId) {
      filter.subject = subjectId;
    }

    if (includeOld !== "true") {
      filter.isActive = true;
    }

    const topics = await Topic.find(filter)
      .populate("subject", "name code class year semester")
      .sort({
        order: 1,
        title: 1,
      });

    return res.status(200).json({
      success: true,
      topics,
    });
  } catch (error) {
    console.error("Get topics error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getTopicById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "topic ID")) return;
    const topic = await Topic.findById(req.params.id).populate(
      "subject",
      "name code class year semester"
    );

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    return res.status(200).json({
      success: true,
      topic,
    });
  } catch (error) {
    console.error("Get topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const updateTopic = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "topic ID")) return;
    const topic = await Topic.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    ).populate(
      "subject",
      "name code class year semester"
    );

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Topic updated successfully",
      topic,
    });
  } catch (error) {
    console.error("Update topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const deleteTopic = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "topic ID")) return;
    const topic = await Topic.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Topic deactivated successfully",
    });
  } catch (error) {
    console.error("Delete topic error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


module.exports = {
  createTopic,
  getTopics,
  getTopicById,
  updateTopic,
  deleteTopic,
};