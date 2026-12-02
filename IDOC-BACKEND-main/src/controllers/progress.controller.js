const progressService = require("../services/progress.service");
const TopicProgress = require("../models/TopicProgress");

/* =========================================================
   GET STUDENT PROGRESS
========================================================= */

const getStudentProgress = async (
  req,
  res
) => {
  try {
    console.log(
      "========== GET STUDENT PROGRESS =========="
    );

    console.log("USER:", req.user);
    console.log("QUERY:", req.query);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const studentId = req.user.id;
    const { subjectId } = req.query;

    const query = {
      studentId,
    };

    if (subjectId) {
      query.subjectId = subjectId;
    }

    console.log("PROGRESS QUERY:", query);

    const progress =
      await TopicProgress
        .find(query)
        .sort({ updatedAt: -1 })
        .lean();

    console.log(
      "PROGRESS COUNT:",
      progress.length
    );

    console.log(
      "PROGRESS DATA:",
      JSON.stringify(progress, null, 2)
    );

    return res.status(200).json({
      success: true,
      progress,
    });

  } catch (error) {
    console.error(
      "GET STUDENT PROGRESS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to fetch progress",
    });
  }
};

const completeTopic = async (req, res) => {
  try {
    console.log("\n========== COMPLETE TOPIC ==========");

    console.log("REQ.USER:", req.user);

    console.log("REQ.BODY:", req.body);

    if (!req.user) {
      console.error("❌ COMPLETE: req.user is undefined");

      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const studentId = req.user.id;

    const {
      subjectId,
      topicId,
      subtopicId,
    } = req.body;

    console.log("STUDENT ID:", studentId);
    console.log("SUBJECT ID:", subjectId);
    console.log("TOPIC ID:", topicId);
    console.log("SUBTOPIC ID:", subtopicId);

    if (!subjectId || !topicId) {
      console.error(
        "❌ COMPLETE: Missing subjectId/topicId"
      );

      return res.status(400).json({
        success: false,
        message:
          "subjectId and topicId are required",
      });
    }

    console.log(
      "MONGO QUERY:",
      {
        studentId,
        subjectId,
        topicId,
        subtopicId: subtopicId || null,
      }
    );

    const progress =
      await TopicProgress.findOneAndUpdate(
        {
          studentId,
          subjectId,
          topicId,
          subtopicId:
            subtopicId || null,
        },

        {
          $set: {
            completed: true,

            completedAt:
              new Date(),

            lastActivityAt:
              new Date(),
          },
        },

        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
        }
      );

    console.log(
      "✅ SAVED TOPIC PROGRESS:"
    );

    console.log(
      JSON.stringify(
        progress,
        null,
        2
      )
    );

    console.log(
      "====================================\n"
    );

    return res.status(200).json({
      success: true,
      message:
        "Progress saved successfully",
      progress,
    });

  } catch (error) {

    console.error(
      "\n❌ COMPLETE TOPIC ERROR:"
    );

    console.error(error);

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to save progress",
    });
  }
};
module.exports = {
  getStudentProgress,
  completeTopic
};