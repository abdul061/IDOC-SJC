const StudentProfile = require("../models/StudentProfile");
const Subject = require("../models/Subject");
const Syllabus = require("../models/Syllabus");

const getStudentNotes = async (req, res) => {
  try {
    const studentId = req.user.id;

    // 1. Find student's academic profile
    const profile = await StudentProfile.findOne({
      student: studentId,
    }).populate("class", "name code");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    // 2. Find subjects belonging to student's
    // class + year + semester
    const subjects = await Subject.find({
      class: profile.class._id,
      year: profile.year,
      semester: profile.semester,
      isActive: true,
    }).lean();

    // 3. Attach syllabus/topic information
    const subjectsWithNotes = await Promise.all(
      subjects.map(async (subject) => {
        const syllabus = await Syllabus.findOne({
          subject: subject._id,
          status: "approved",
        }).lean();

        const topics = [];

        if (syllabus?.units) {
          syllabus.units.forEach((unit) => {
            const unitTopics =
              unit.topics ||
              unit.subtopics ||
              [];

            unitTopics.forEach((topic) => {
              topics.push({
                _id:
                  topic._id ||
                  `${subject._id}-${unit.number}-${topic.title}`,

                name: topic.title || topic.name,

                summary:
                  topic.description ||
                  topic.content ||
                  "",

                unitNumber: unit.number,

                unitTitle:
                  unit.title ||
                  `Unit ${unit.number}`,

                subtopics:
                  topic.subtopics || [],
              });
            });
          });
        }

        return {
          _id: subject._id,
          code: subject.code,
          name: subject.name,

          year: subject.year,
          semester: subject.semester,

          class: subject.class,

          topics,
        };
      })
    );

    return res.status(200).json({
      success: true,

      profile: {
        year: profile.year,
        semester: profile.semester,
        class: profile.class,
      },

      subjects: subjectsWithNotes,
    });
  } catch (error) {
    console.error(
      "Get student notes error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to load student notes",
    });
  }
};

module.exports = {
  getStudentNotes,
};