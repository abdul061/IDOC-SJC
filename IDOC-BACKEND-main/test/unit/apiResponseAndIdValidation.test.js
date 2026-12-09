const test = require("node:test");
const assert = require("node:assert/strict");

const subjectController = require("../../src/controllers/subject.controller");
const courseController = require("../../src/controllers/course.controller");
const classController = require("../../src/controllers/class.controller");
const topicController = require("../../src/controllers/topic.controller");
const contentController = require("../../src/controllers/content.controller");
const syllabusController = require("../../src/controllers/syllabus.controller");
const notificationController = require("../../src/controllers/notification.controller");
const StudentProfile = require("../../src/models/StudentProfile");
const Subject = require("../../src/models/Subject");

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("controllers reject invalid ObjectIds with 400 JSON instead of Mongoose CastError", async () => {
  const r1 = mockRes();
  await subjectController.getStudentSubjectDetails({ user: { id: "u1" }, params: { subjectId: "bad" } }, r1);
  assert.equal(r1.statusCode, 400);
  assert.equal(r1.body.success, false);

  const r2 = mockRes();
  await subjectController.getSubjectById({ user: { role: "hod" }, params: { id: "bad" } }, r2);
  assert.equal(r2.statusCode, 400);
  assert.equal(r2.body.success, false);

  const r3 = mockRes();
  await courseController.getCourseById({ user: { role: "hod" }, params: { id: "bad" } }, r3);
  assert.equal(r3.statusCode, 400);
  assert.equal(r3.body.success, false);

  const r4 = mockRes();
  await classController.getClassById({ user: { role: "hod" }, params: { id: "bad" } }, r4);
  assert.equal(r4.statusCode, 400);
  assert.equal(r4.body.success, false);

  const r5 = mockRes();
  await topicController.getTopicById({ user: { role: "staff" }, params: { id: "bad" } }, r5);
  assert.equal(r5.statusCode, 400);
  assert.equal(r5.body.success, false);

  const r6 = mockRes();
  await contentController.getContentById({ user: { role: "student" }, params: { id: "bad" } }, r6);
  assert.equal(r6.statusCode, 400);
  assert.equal(r6.body.success, false);

  const r7 = mockRes();
  await syllabusController.getSyllabusBySubject({ params: { subjectId: "bad" } }, r7);
  assert.equal(r7.statusCode, 400);
  assert.equal(r7.body.success, false);

  const r8 = mockRes();
  await notificationController.markRead({ user: { role: "student" }, params: { id: "bad" } }, r8);
  assert.equal(r8.statusCode, 400);
  assert.equal(r8.body.success, false);
});

test("getStudentSubjectDetails returns 404 when subject is not found for valid ObjectId", async () => {
  const origProfile = StudentProfile.findOne;
  const origSubject = Subject.findOne;
  StudentProfile.findOne = () => ({ lean: async () => ({ class: "c1", year: 2, semester: 4 }) });
  Subject.findOne = () => ({ populate: () => ({ lean: async () => null }) });

  try {
    const res = mockRes();
    await subjectController.getStudentSubjectDetails(
      { user: { id: "u1" }, params: { subjectId: "6b14249d9a161ae2e3b7352a" } },
      res
    );
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Subject not found");
  } finally {
    StudentProfile.findOne = origProfile;
    Subject.findOne = origSubject;
  }
});

test("syllabus routes load cleanly without missing middleware reference", () => {
  const syllabusRoutes = require("../../src/routes/syllabus.routes");
  assert.ok(syllabusRoutes);
});
