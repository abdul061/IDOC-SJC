const test = require("node:test");
const assert = require("node:assert/strict");

const subjectController = require("../../src/controllers/subject.controller");
const studentNotesController = require("../../src/controllers/studentNotes.controller");
const subjectPermission = require("../../src/services/subjectPermission.service");
const StudentProfile = require("../../src/models/StudentProfile");
const Class = require("../../src/models/Class");
const Subject = require("../../src/models/Subject");
const Syllabus = require("../../src/models/Syllabus");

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

test("student can access subjects in their class and sibling classes of the same course regardless of year/semester", async () => {
  const origProfile = StudentProfile.findOne;
  const origClassFindById = Class.findById;
  const origClassFind = Class.find;
  const origSubjectFindOne = Subject.findOne;
  const origSubjectFindById = Subject.findById;
  const origSyllabusFindOne = Syllabus.findOne;

  // Student is in class-1 (year 1, sem 1) of course-A
  StudentProfile.findOne = () => ({
    select: () => ({
      lean: async () => ({
        student: "student-1",
        class: "class-1",
        year: 1,
        semester: 1,
      }),
    }),
  });
  Class.findById = () => ({
    select: () => ({
      lean: async () => ({ _id: "class-1", course: "course-A" }),
    }),
  });
  Class.find = () => ({
    distinct: async () => ["class-1", "class-2"],
  });
  Syllabus.findOne = () => ({ lean: async () => ({ units: [] }) });

  try {
    // 1. Subject in class-2 (same course-A) with year 2026 -> ALLOWED
    Subject.findOne = () => ({
      populate: () => ({
        lean: async () => ({
          _id: "6b14249d9a161ae2e3b7352a",
          name: "JAVA",
          code: "MIT21A",
          year: 2026,
          semester: 2,
          class: { _id: "class-2", name: "MSc IT Sem 2", course: { _id: "course-A", name: "MSc IT" } },
          isActive: true,
        }),
      }),
    });

    const okRes = mockRes();
    await subjectController.getStudentSubjectDetails(
      { user: { id: "student-1", role: "student" }, params: { subjectId: "6b14249d9a161ae2e3b7352a" } },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.success, true);
    assert.equal(okRes.body.subject.name, "JAVA");

    // 2. canViewSubject returns true for same-course subject, false for different course
    Subject.findById = (id) => ({
      select: () => ({
        lean: async () =>
          id === "subj-same-course"
            ? { _id: id, class: "class-2", isActive: true }
            : { _id: id, class: "class-other-course", isActive: true },
      }),
    });
    assert.equal(
      await subjectPermission.canViewSubject({ id: "student-1", role: "student" }, "subj-same-course"),
      true
    );
    assert.equal(
      await subjectPermission.canViewSubject({ id: "student-1", role: "student" }, "subj-other-course"),
      false
    );

    // 3. Subject from another course -> 403
    Subject.findOne = () => ({
      populate: () => ({
        lean: async () => ({
          _id: "6b14249d9a161ae2e3b7352b",
          name: "Other Course Subject",
          class: { _id: "class-other-course", course: { _id: "course-B" } },
          isActive: true,
        }),
      }),
    });
    const forbiddenRes = mockRes();
    await subjectController.getStudentSubjectDetails(
      { user: { id: "student-1", role: "student" }, params: { subjectId: "6b14249d9a161ae2e3b7352b" } },
      forbiddenRes
    );
    assert.equal(forbiddenRes.statusCode, 403);
    assert.equal(forbiddenRes.body.success, false);
  } finally {
    StudentProfile.findOne = origProfile;
    Class.findById = origClassFindById;
    Class.find = origClassFind;
    Subject.findOne = origSubjectFindOne;
    Subject.findById = origSubjectFindById;
    Syllabus.findOne = origSyllabusFindOne;
  }
});

test("GET /api/subjects scopes student results to their class and course classes", async () => {
  const origProfile = StudentProfile.findOne;
  const origClassFindById = Class.findById;
  const origClassFind = Class.find;
  const origSubjectFind = Subject.find;

  let capturedFilter = null;
  StudentProfile.findOne = () => ({
    select: () => ({
      lean: async () => ({ student: "student-1", class: "class-1", year: 1, semester: 1 }),
    }),
  });
  Class.findById = () => ({
    select: () => ({
      lean: async () => ({ _id: "class-1", course: "course-A" }),
    }),
  });
  Class.find = () => ({
    distinct: async () => ["class-1", "class-2"],
  });
  Subject.find = (filter) => {
    capturedFilter = filter;
    return {
      populate: () => ({
        sort: async () => [{ _id: "s1", name: "JAVA" }],
      }),
    };
  };

  try {
    const res = mockRes();
    await subjectController.getSubjects({ user: { id: "student-1", role: "student" }, query: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(capturedFilter.class, { $in: ["class-1", "class-2"] });
    assert.equal(res.body.subjects.length, 1);

    // Without profile -> returns empty array safely
    StudentProfile.findOne = () => ({
      select: () => ({ lean: async () => null }),
    });
    const noProfileRes = mockRes();
    await subjectController.getSubjects({ user: { id: "student-2", role: "student" }, query: {} }, noProfileRes);
    assert.equal(noProfileRes.statusCode, 200);
    assert.deepEqual(noProfileRes.body.subjects, []);
  } finally {
    StudentProfile.findOne = origProfile;
    Class.findById = origClassFindById;
    Class.find = origClassFind;
    Subject.find = origSubjectFind;
  }
});

test("getStudentNotes returns notes across all subjects of the student's class and course", async () => {
  const origProfile = StudentProfile.findOne;
  const origClassFindById = Class.findById;
  const origClassFind = Class.find;
  const origSubjectFind = Subject.find;
  const origSyllabusFindOne = Syllabus.findOne;

  let capturedNotesFilter = null;
  StudentProfile.findOne = () => ({
    populate: async () => ({ _id: "p1", class: { _id: "class-1", name: "MSc IT" }, year: 1, semester: 1 }),
    select: () => ({
      lean: async () => ({ student: "student-1", class: "class-1", year: 1, semester: 1 }),
    }),
  });
  Class.findById = () => ({
    select: () => ({
      lean: async () => ({ _id: "class-1", course: "course-A" }),
    }),
  });
  Class.find = () => ({
    distinct: async () => ["class-1", "class-2"],
  });
  Subject.find = (filter) => {
    capturedNotesFilter = filter;
    return {
      lean: async () => [{ _id: "s1", code: "MIT21A", name: "JAVA", year: 2026, semester: 1, class: "class-2" }],
    };
  };
  Syllabus.findOne = () => ({
    lean: async () => ({ units: [{ number: 1, title: "Intro", topics: [{ title: "JVM" }] }] }),
  });

  try {
    const res = mockRes();
    await studentNotesController.getStudentNotes({ user: { id: "student-1", role: "student" } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.deepEqual(capturedNotesFilter.class, { $in: ["class-1", "class-2"] });
    assert.equal(capturedNotesFilter.year, undefined);
    assert.equal(capturedNotesFilter.semester, undefined);
    assert.equal(res.body.subjects.length, 1);
    assert.equal(res.body.subjects[0].topics.length, 1);
  } finally {
    StudentProfile.findOne = origProfile;
    Class.findById = origClassFindById;
    Class.find = origClassFind;
    Subject.find = origSubjectFind;
    Syllabus.findOne = origSyllabusFindOne;
  }
});
