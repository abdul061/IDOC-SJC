const assessmentService =
  require("../services/learningAssessment.service");

const createRecallAssessment = async (req, res) => {
  try {
    console.log("RECALL USER:", req.user);
    console.log("RECALL BODY:", req.body);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    const studentId = req.user.id;

    const {
      subjectId,
      topicId,
      subtopicId,
      unitTitle,
      mainTopicTitle,
      subtopicTitle,
      subtopicContent,
    } = req.body;

    if (
      !subjectId ||
      !topicId ||
      !mainTopicTitle
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing assessment information",
      });
    }

    const assessment =
      await assessmentService.createAssessment({
        studentId,
        subjectId,
        topicId,
        subtopicId,
        unitTitle,
        mainTopicTitle,
        subtopicTitle,
        subtopicContent,
      });

    return res.status(201).json({
      success: true,
      assessment: {
        id: assessment._id,
        question: assessment.question,
        options: assessment.options,
        explanation: null,
      },
    });

  } catch (error) {
    console.error(
      "CREATE RECALL ASSESSMENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to generate recall question",
    });
  }
};

const answerRecallAssessment = async (
  req,
  res
) => {
  try {
    const studentId =
      req.user.id;

    const {
      assessmentId,
      answer,
    } = req.body;

    if (
      !assessmentId ||
      typeof answer !== "number"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Assessment ID and answer are required",
      });
    }

    const assessment =
      await assessmentService.answerAssessment({
        assessmentId,
        studentId,
        answer,
      });
      

    return res.status(200).json({
      success: true,

      result: {
        isCorrect:
          assessment.isCorrect,

        score:
          assessment.score,

        explanation:
          assessment.explanation,
      },
    });
  } catch (error) {
    console.error(
      "ANSWER RECALL ASSESSMENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Failed to submit answer",
    });
  }
};


module.exports = {
  createRecallAssessment,
  answerRecallAssessment,
};