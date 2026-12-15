const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-secret";

const User = require("../../src/models/User");
const Course = require("../../src/models/Course");
const Class = require("../../src/models/Class");
const Subject = require("../../src/models/Subject");
const StudentProfile = require("../../src/models/StudentProfile");
const FacultyProfile = require("../../src/models/FacultyProfile");
const HodProfile = require("../../src/models/HodProfile");
const EnrollmentRecord = require("../../src/models/EnrollmentRecord");
const StaffDepartment = require("../../src/models/StaffDepartment");
const HODDepartment = require("../../src/models/HODDepartment");
const SubjectAssignment = require("../../src/models/subjectAssignment.model");
const ProfileChangeRequest = require("../../src/models/ProfileChangeRequest");
const AuditLog = require("../../src/models/AuditLog");

const onboardingService = require("../../src/services/onboarding.service");
const { getStudentAccessibleClassIds } = require("../../src/services/subjectPermission.service");

const authMeRoutes = require("../../src/routes/auth.me.routes");
const onboardingRoutes = require("../../src/routes/onboarding.routes");
const studentProfileRoutes = require("../../src/routes/student.profile.routes");
const facultyRoutes = require("../../src/routes/faculty.routes");
const hodProfileRoutes = require("../../src/routes/hodProfile.routes");
const adminUsersRoutes = require("../../src/routes/adminUsers.routes");

const app = express();
app.use(express.json());
app.use("/api/auth/me", authMeRoutes);
app.use("/api/onboarding", onboardingRoutes);
app.use("/api/student", studentProfileRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/hod", hodProfileRoutes);
app.use("/api/admin", adminUsersRoutes);

let server;
let base;

function makeToken(user) {
  return jwt.sign(
    { id: String(user._id), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

function makeChain(result) {
  return {
    populate() {
      return this;
    },
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    lean: async () => result,
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
}

function withStubs(patches, fn) {
  const originals = patches.map(([obj, key, impl]) => {
    const prev = obj[key];
    obj[key] = impl;
    return [obj, key, prev];
  });
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [obj, key, prev] of originals.reverse()) {
        obj[key] = prev;
      }
    });
}

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test("Normalization & format validation for roll numbers and employee IDs", () => {
  assert.equal(onboardingService.normalizeRollNumber("  msit 2026-001 "), "MSIT2026-001");
  assert.equal(onboardingService.validateRollNumberFormat("MSIT2026001").valid, true);
  assert.equal(onboardingService.validateRollNumberFormat("AB").valid, false);
  assert.equal(onboardingService.validateRollNumberFormat("").valid, false);

  assert.equal(onboardingService.normalizeEmployeeId(" emp 102 "), "EMP102");
  assert.equal(onboardingService.validateEmployeeIdFormat("FAC102").valid, true);
  assert.equal(onboardingService.validateEmployeeIdFormat("X").valid, false);
});

test("resolveUserSessionState routes incomplete, pending, approved, and admin accounts accurately", async () => {
  const uid = new mongoose.Types.ObjectId();

  // Admin never forced into onboarding
  const adminState = await onboardingService.resolveUserSessionState({
    _id: uid,
    name: "Root Admin",
    email: "admin@idoc.test",
    role: "admin",
    isActive: true,
  });
  assert.equal(adminState.profileCompleted, true);
  assert.equal(adminState.redirectTo, "/admin/dashboard");

  // Incomplete student
  await withStubs(
    [[StudentProfile, "findOne", () => makeChain(null)]],
    async () => {
      const s = await onboardingService.resolveUserSessionState({
        _id: uid,
        name: "New Student",
        email: "stud@idoc.test",
        role: "student",
      });
      assert.equal(s.onboardingStatus, "INCOMPLETE");
      assert.equal(s.profileCompleted, false);
      assert.equal(s.redirectTo, "/onboarding/student");
    }
  );

  // Pending faculty
  await withStubs(
    [
      [
        FacultyProfile,
        "findOne",
        () =>
          makeChain({
            _id: new mongoose.Types.ObjectId(),
            employeeId: "FAC201",
            department: { _id: new mongoose.Types.ObjectId(), name: "MSc IT", code: "MSIT" },
            facultyStatus: "PENDING_APPROVAL",
          }),
      ],
      [StaffDepartment, "find", () => makeChain([])],
      [SubjectAssignment, "find", () => makeChain([])],
    ],
    async () => {
      const f = await onboardingService.resolveUserSessionState({
        _id: uid,
        name: "Pending Faculty",
        email: "fac@idoc.test",
        role: "staff",
      });
      assert.equal(f.onboardingStatus, "PENDING_APPROVAL");
      assert.equal(f.profileCompleted, false);
      assert.equal(f.redirectTo, "/onboarding/pending");
    }
  );

  // Approved HOD
  await withStubs(
    [
      [
        HodProfile,
        "findOne",
        () =>
          makeChain({
            _id: new mongoose.Types.ObjectId(),
            employeeId: "HOD001",
            department: { _id: new mongoose.Types.ObjectId(), name: "MSc IT", code: "MSIT" },
            departmentAssignmentStatus: "APPROVED",
          }),
      ],
      [HODDepartment, "find", () => makeChain([])],
    ],
    async () => {
      const h = await onboardingService.resolveUserSessionState({
        _id: uid,
        name: "Dr. HOD",
        email: "hod@idoc.test",
        role: "hod",
      });
      assert.equal(h.onboardingStatus, "APPROVED");
      assert.equal(h.profileCompleted, true);
      assert.equal(h.redirectTo, "/hod");
    }
  );
});

test("Test B & C: Student onboarding rejects duplicate roll numbers (409) and mismatched course/class (400)", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const courseA = new mongoose.Types.ObjectId();
  const courseB = new mongoose.Types.ObjectId();
  const classInB = new mongoose.Types.ObjectId();
  const studentUser = { _id: studentId, name: "Stud One", email: "s1@idoc.test", role: "student" };
  const token = makeToken(studentUser);

  // Test B: duplicate roll number
  await withStubs(
    [
      [User, "findById", () => makeChain(studentUser)],
      [
        StudentProfile,
        "findOne",
        (q) => {
          if (q?.student === String(studentId) && Object.keys(q).length === 1) {
            return makeChain(null);
          }
          return makeChain({ _id: new mongoose.Types.ObjectId() });
        },
      ],
    ],
    async () => {
      const res = await fetch(`${base}/api/onboarding/student/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rollNumber: "MSIT2026001",
          courseId: String(courseA),
          classId: String(classInB),
          academicYear: "2026-2027",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.match(data.message, /already assigned/i);
    }
  );

  // Test C: invalid class belonging to another course
  await withStubs(
    [
      [User, "findById", () => makeChain(studentUser)],
      [StudentProfile, "findOne", () => makeChain(null)],
      [Course, "findOne", () => makeChain({ _id: courseA, name: "MSc IT", code: "MSIT" })],
      [
        Class,
        "findOne",
        () =>
          makeChain({
            _id: classInB,
            name: "MCA-26",
            course: courseB,
            academicYear: "2026-2027",
          }),
      ],
    ],
    async () => {
      const res = await fetch(`${base}/api/onboarding/student/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rollNumber: "MSIT2026002",
          courseId: String(courseA),
          classId: String(classInB),
          academicYear: "2026-2027",
        }),
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.match(data.message, /does not belong/i);
    }
  );
});

test("Test A: First-time student onboarding activates immediately without admin approval and blocks re-onboarding", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const classId = new mongoose.Types.ObjectId();
  const studentUser = {
    _id: studentId,
    name: "Asha Student",
    email: "asha@idoc.test",
    role: "student",
    isActive: true,
  };
  const token = makeToken(studentUser);

  const runOnboarding = async (enrollmentRecordMock) => {
    let savedStatus = null;
    let savedProfile = null;
    let body = null;
    await withStubs(
      [
        [User, "findById", () => makeChain(studentUser)],
        [
          User,
          "findByIdAndUpdate",
          (_id, update) => {
            savedStatus = update?.$set?.onboardingStatus;
            return makeChain({
              ...studentUser,
              onboardingStatus: savedStatus,
              profileCompleted: savedStatus === "APPROVED",
            });
          },
        ],
        [
          StudentProfile,
          "findOne",
          (q) => {
            if (q && q.rollNumber) return makeChain(null);
            return makeChain(savedProfile);
          },
        ],
        [
          StudentProfile,
          "findOneAndUpdate",
          (_q, update) => {
            savedProfile = {
              _id: new mongoose.Types.ObjectId(),
              ...update.$set,
              course: { _id: courseId, name: "MSc IT", code: "MSIT" },
              class: { _id: classId, name: "mscit26-28", course: courseId, academicYear: "2026-2028" },
            };
            return savedProfile;
          },
        ],
        [Course, "findOne", () => makeChain({ _id: courseId, name: "MSc IT", code: "MSIT" })],
        [
          Class,
          "findOne",
          () =>
            makeChain({
              _id: classId,
              name: "mscit26-28",
              course: courseId,
              academicYear: "2026-2028",
              year: 1,
              semester: 1,
            }),
        ],
        [EnrollmentRecord, "findOne", () => makeChain(enrollmentRecordMock)],
        [ProfileChangeRequest, "countDocuments", async () => 0],
        [AuditLog, "create", async () => ({})],
      ],
      async () => {
        const res = await fetch(`${base}/api/onboarding/student/complete`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rollNumber: "msit2026099",
            courseId: String(courseId),
            classId: String(classId),
            academicYear: "2026-2028",
          }),
        });
        assert.equal(res.status, 200);
        body = await res.json();
      }
    );
    return { savedStatus, body };
  };

  const withoutRecord = await runOnboarding(null);
  assert.equal(withoutRecord.savedStatus, "APPROVED");
  assert.equal(withoutRecord.body.enrollmentStatus, "APPROVED");
  assert.equal(withoutRecord.body.user.profileCompleted, true);
  assert.equal(withoutRecord.body.user.redirectTo, "/student");

  const withRecord = await runOnboarding({
    _id: new mongoose.Types.ObjectId(),
    rollNumber: "MSIT2026099",
    course: courseId,
    class: classId,
    academicYear: "2026-2028",
    year: 1,
    semester: 1,
  });
  assert.equal(withRecord.savedStatus, "APPROVED");

  // Already-onboarded student cannot re-submit initial onboarding to overwrite assignment
  await withStubs(
    [
      [User, "findById", () => makeChain(studentUser)],
      [
        StudentProfile,
        "findOne",
        () =>
          makeChain({
            student: studentId,
            rollNumber: "MSIT2026099",
            class: classId,
            enrollmentStatus: "APPROVED",
          }),
      ],
    ],
    async () => {
      const res = await fetch(`${base}/api/onboarding/student/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rollNumber: "MSIT2026NEW",
          courseId: String(courseId),
          classId: String(classId),
          academicYear: "2026-2028",
        }),
      });
      assert.equal(res.status, 409);
    }
  );
});

test("Onboarded student must use change-request workflow even for personal info updates", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const courseId = new mongoose.Types.ObjectId();
  const classId = new mongoose.Types.ObjectId();
  const stud = {
    _id: studentId,
    name: "Onboarded Stud",
    email: "onb@idoc.test",
    role: "student",
    isActive: true,
    onboardingStatus: "APPROVED",
    profileCompleted: true,
  };
  const studToken = makeToken(stud);

  await withStubs(
    [
      [User, "findById", () => makeChain(stud)],
      [
        StudentProfile,
        "findOne",
        () =>
          makeChain({
            student: studentId,
            rollNumber: "MSIT2026777",
            course: { _id: courseId, name: "MSc IT", code: "MSIT" },
            class: { _id: classId, name: "mscit26-28", course: courseId, academicYear: "2026-2028" },
            academicYear: "2026-2028",
            enrollmentStatus: "APPROVED",
          }),
      ],
      [ProfileChangeRequest, "countDocuments", async () => 0],
    ],
    async () => {
      const directProfileEdit = await fetch(`${base}/api/student/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studToken}`,
        },
        body: JSON.stringify({ name: "Direct Bypass Name" }),
      });
      assert.equal(directProfileEdit.status, 403);

      const directAuthMeEdit = await fetch(`${base}/api/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studToken}`,
        },
        body: JSON.stringify({ name: "Direct Bypass Name" }),
      });
      assert.equal(directAuthMeEdit.status, 403);
    }
  );
});

test("Test H: Authorization enforces non-admin 403 on admin endpoints & forbids student role/class tampering", async () => {
  const uid = new mongoose.Types.ObjectId();
  for (const role of ["student", "staff", "hod"]) {
    const actor = { _id: uid, name: "NonAdmin", email: `${role}@idoc.test`, role, isActive: true };
    const token = makeToken(actor);

    await withStubs([[User, "findById", () => makeChain(actor)]], async () => {
      const resUsers = await fetch(`${base}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(resUsers.status, 403, `${role} should be blocked from GET /api/admin/users`);

      const resApprove = await fetch(`${base}/api/admin/users/${uid}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(resApprove.status, 403, `${role} cannot self-approve`);
    });
  }

  // Student cannot directly patch protected academic or role fields via PUT /api/student/profile
  const stud = { _id: uid, name: "Stud", email: "stud@idoc.test", role: "student", isActive: true };
  const studToken = makeToken(stud);
  await withStubs([[User, "findById", () => makeChain(stud)]], async () => {
    for (const forbiddenPayload of [
      { role: "admin" },
      { classId: String(new mongoose.Types.ObjectId()) },
      { rollNumber: "HACK001" },
      { enrollmentStatus: "APPROVED" },
    ]) {
      const res = await fetch(`${base}/api/student/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${studToken}`,
        },
        body: JSON.stringify(forbiddenPayload),
      });
      assert.equal(res.status, 403);
    }
  });

  // Non-student cannot submit student change request
  const staff = { _id: uid, name: "Staff", email: "staff@idoc.test", role: "staff", isActive: true };
  const staffToken = makeToken(staff);
  await withStubs([[User, "findById", () => makeChain(staff)]], async () => {
    const res = await fetch(`${base}/api/student/profile/change-request`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ requestType: "CLASS_CHANGE" }),
    });
    assert.equal(res.status, 403);
  });
});

test("Pending student receives empty accessible class IDs until approved", async () => {
  const uid = new mongoose.Types.ObjectId();
  await withStubs(
    [
      [
        StudentProfile,
        "findOne",
        () =>
          makeChain({
            student: uid,
            class: new mongoose.Types.ObjectId(),
            enrollmentStatus: "PENDING_APPROVAL",
          }),
      ],
    ],
    async () => {
      const result = await getStudentAccessibleClassIds(uid);
      assert.deepEqual(result.classIds, []);
      assert.equal(result.profile, null);
    }
  );
});
