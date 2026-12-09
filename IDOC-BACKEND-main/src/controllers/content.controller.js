const { ensureValidObjectId } = require("../utils/validateObjectId");
const Content = require("../models/Content");

const createContent = async (req, res) => {
  try {
    const {
      topic,
      title,
      type,
      content,
      fileUrl,
      isAiGenerated,
    } = req.body;

    if (!topic || !title || !type) {
      return res.status(400).json({
        success: false,
        message: "Topic, title and type are required",
      });
    }

    const newContent = await Content.create({
      topic,
      title,
      type,
      content,
      fileUrl,
      isAiGenerated: isAiGenerated || false,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Content created successfully",
      content: newContent,
    });
  } catch (error) {
    console.error("Create content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getContent = async (req, res) => {
  try {
    const { topicId, type, includeUnpublished } = req.query;

    const filter = {
      isActive: true,
    };

    if (topicId) {
      filter.topic = topicId;
    }

    if (type) {
      filter.type = type;
    }

    // Students normally receive only published content.
    // Staff/HOD can request unpublished content.
    if (includeUnpublished !== "true") {
      filter.isPublished = true;
    }

    const content = await Content.find(filter)
      .populate("topic", "title subject")
      .populate("createdBy", "name email role")
      .sort({
        createdAt: -1,
      });

    return res.status(200).json({
      success: true,
      content,
    });
  } catch (error) {
    console.error("Get content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const getContentById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "content ID")) return;
    const content = await Content.findOne({
      _id: req.params.id,
      isActive: true,
    })
      .populate("topic", "title subject")
      .populate("createdBy", "name email role");

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    // Don't allow students to access unpublished content.
    if (
      !content.isPublished &&
      req.user.role === "student"
    ) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    return res.status(200).json({
      success: true,
      content,
    });
  } catch (error) {
    console.error("Get content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const updateContent = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "content ID")) return;
    const content = await Content.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Content updated successfully",
      content,
    });
  } catch (error) {
    console.error("Update content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const publishContent = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "content ID")) return;
    const content = await Content.findByIdAndUpdate(
      req.params.id,
      {
        isPublished: true,
      },
      {
        new: true,
      }
    );

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Content published successfully",
      content,
    });
  } catch (error) {
    console.error("Publish content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


const deleteContent = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res, "content ID")) return;
    const content = await Content.findByIdAndUpdate(
      req.params.id,
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Content deactivated successfully",
    });
  } catch (error) {
    console.error("Delete content error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};


module.exports = {
  createContent,
  getContent,
  getContentById,
  updateContent,
  publishContent,
  deleteContent,
};