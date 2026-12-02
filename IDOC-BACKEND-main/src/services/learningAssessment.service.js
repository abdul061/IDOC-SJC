const LearningAssessment =
  require("../models/LearningAssessment");

const {
  generateAIRecallQuestion,
} = require("./ai.service");

const TopicProgress =
  require("../models/TopicProgress");
/* =========================================================
   CREATE RECALL ASSESSMENT
========================================================= */

const createAssessment = async ({
  studentId,
  subjectId,
  topicId,
  subtopicId,

  unitTitle,
  mainTopicTitle,
  subtopicTitle,
  subtopicContent,
}) => {

  const question =
    await generateAIRecallQuestion({
      unitTitle,
      mainTopicTitle,
      subtopicTitle,
      subtopicContent,
    });


  const assessment =
    await LearningAssessment.create({

      studentId,

      subjectId,

      topicId,

      subtopicId:
        subtopicId || null,

      type:
        "completion_recall",

      question:
        question.question,

      options:
        question.options,

      correctAnswer:
        question.correctAnswer,

      explanation:
        question.explanation,

      source:
        "openrouter",
    });


  return assessment;
};


/* =========================================================
   ANSWER RECALL
========================================================= */

const answerAssessment = async ({
  assessmentId,
  studentId,
  answer,
}) => {
  const assessment =
    await LearningAssessment.findOne({
      _id: assessmentId,
      studentId,
    });

  if (!assessment) {
    throw new Error(
      "Assessment not found"
    );
  }

  if (assessment.answeredAt) {
    throw new Error(
      "Assessment has already been answered"
    );
  }

  const selectedAnswer =
    Number(answer);

  const isCorrect =
    selectedAnswer ===
    Number(assessment.correctAnswer);

  const score =
    isCorrect ? 100 : 0;

  assessment.studentAnswer =
    selectedAnswer;

  assessment.isCorrect =
    isCorrect;

  assessment.score =
    score;

  assessment.answeredAt =
    new Date();

  await assessment.save();


  /*
   * ========================================================
   * UPDATE PERSISTENT TOPIC PROGRESS
   * ========================================================
   */

  await TopicProgress.findOneAndUpdate(
    {
      studentId,
      subjectId:
        assessment.subjectId,
      topicId:
        assessment.topicId,
      subtopicId:
        assessment.subtopicId || null,
    },

    {
      $set: {
        completed: true,
        completedAt: new Date(),

        lastRecallScore:
          score,

        understanding:
          score,

        lastActivityAt:
          new Date(),
      },

      $inc: {
        recallAttempts: 1,

        recallCorrect:
          isCorrect ? 1 : 0,
      },
    },

    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );


  return assessment;
};
/* =========================================================
   EXPORT
========================================================= */

module.exports = {
  createAssessment,
  answerAssessment,
};