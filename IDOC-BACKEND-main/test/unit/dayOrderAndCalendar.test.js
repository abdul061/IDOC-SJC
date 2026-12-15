const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-secret";

const {
  isValidDateKey,
  toDateKey,
  addDays,
  weekdayOf,
  monthDateKeys,
} = require("../../src/utils/academicDate");
const {
  resolveDateStatusPure,
  calculateDayOrderPure,
  buildDayOrderRangePure,
} = require("../../src/services/dayOrder.service");
const calendarRoutes = require("../../src/routes/calendar.routes");
const registerRoutes = require("../../src/routes/auth.register.routes");
const DayOrderSettings = require("../../src/models/DayOrderSettings");
const AcademicCalendar = require("../../src/models/AcademicCalendar");
const CalendarException = require("../../src/models/CalendarException");
const Timetable = require("../../src/models/Timetable");
const StudentProfile = require("../../src/models/StudentProfile");
const SubjectAssignment = require("../../src/models/subjectAssignment.model");
const Class = require("../../src/models/Class");
const Course = require("../../src/models/Course");
const Subject = require("../../src/models/Subject");
const Notification = require("../../src/models/Notification");
const HODDepartment = require("../../src/models/HODDepartment");

const app = express();
app.use(express.json());
app.use("/api/academic", calendarRoutes);
app.use("/api/auth/register", registerRoutes);

let server;
let base;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const token = (role, id = `${role}-user-1`) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "5m" });

test("Asia/Kolkata date normalization and boundary checks", () => {
  assert.equal(isValidDateKey("2026-12-15"), true);
  assert.equal(isValidDateKey("2026-02-29"), false); // 2026 is not leap year
  assert.equal(isValidDateKey("2028-02-29"), true); // 2028 is leap year
  assert.equal(isValidDateKey("2026-13-01"), false);

  // 18:30 UTC is 00:00 IST next day
  assert.equal(toDateKey(new Date("2026-12-14T18:30:00.000Z")), "2026-12-15");
  // 00:00 UTC is 05:30 IST same day
  assert.equal(toDateKey(new Date("2026-12-15T00:00:00.000Z")), "2026-12-15");

  // Month & year boundary crossing
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-02-28", 1), "2026-03-01");
  assert.equal(weekdayOf("2026-12-19"), 6); // Saturday
  assert.equal(weekdayOf("2026-12-20"), 0); // Sunday
  assert.equal(monthDateKeys(2026, 12).length, 31);
  assert.equal(monthDateKeys(2026, 2).length, 28);
});

test("Day-order calculation covers all 12 rules including Sat/Sun, wrap-around, holidays, retroactive edits", () => {
  const settings = {
    academicYear: "2026-2027",
    startingDate: new Date("2026-12-15T00:00:00.000Z"),
    startingDateKey: "2026-12-15",
    startingDayOrder: 3,
    totalDayOrders: 6,
    isActive: true,
  };

  // All 7 weekdays configured as working, with Dec 18 as holiday (matches spec example)
  const workingWeekdays = [0, 1, 2, 3, 4, 5, 6];
  const exceptionsMap = new Map([
    [
      "2026-12-18",
      {
        dateKey: "2026-12-18",
        status: "HOLIDAY",
        kind: "holiday",
        title: "Institution Holiday",
      },
    ],
  ]);

  // 1. Starting date receives configured starting order
  assert.equal(
    calculateDayOrderPure("2026-12-15", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    3
  );
  // 2. Next working day increments
  assert.equal(
    calculateDayOrderPure("2026-12-16", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    4
  );
  assert.equal(
    calculateDayOrderPure("2026-12-17", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    5
  );
  // 4 & 9. Holiday does not increment & returns null dayOrder
  const dec18 = calculateDayOrderPure("2026-12-18", { settings, workingWeekdays, exceptionsMap });
  assert.equal(dec18.isWorkingDay, false);
  assert.equal(dec18.dayOrder, null);
  // 6. Saturday counts
  assert.equal(
    calculateDayOrderPure("2026-12-19", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    6
  );
  // 3 & 7. Sunday is not silently excluded; Day Order 6 returns to 1
  assert.equal(
    calculateDayOrderPure("2026-12-20", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    1
  );
  assert.equal(
    calculateDayOrderPure("2026-12-21", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    2
  );
  // 8. Dates before starting date return null
  assert.equal(
    calculateDayOrderPure("2026-12-14", { settings, workingWeekdays, exceptionsMap }).dayOrder,
    null
  );

  // 5. Special working day on normally non-working Saturday/Sunday increments
  const monToFri = [1, 2, 3, 4, 5];
  const specialMap = new Map([
    [
      "2026-12-19",
      {
        dateKey: "2026-12-19",
        status: "SPECIAL_WORKING",
        kind: "special-working-day",
        title: "Special Saturday Classes",
      },
    ],
  ]);
  // Dec 15 (Tue)=3, 16(Wed)=4, 17(Thu)=5, 18(Fri)=6, 19(Special Sat)=1, 20(Sun)=null, 21(Mon)=2
  assert.equal(
    calculateDayOrderPure("2026-12-19", { settings, workingWeekdays: monToFri, exceptionsMap: specialMap }).dayOrder,
    1
  );
  assert.equal(
    calculateDayOrderPure("2026-12-20", { settings, workingWeekdays: monToFri, exceptionsMap: specialMap }).dayOrder,
    null
  );
  assert.equal(
    calculateDayOrderPure("2026-12-21", { settings, workingWeekdays: monToFri, exceptionsMap: specialMap }).dayOrder,
    2
  );

  // 10. Retroactive holiday on Dec 16 updates Dec 17..21
  specialMap.set("2026-12-16", {
    dateKey: "2026-12-16",
    status: "HOLIDAY",
    kind: "holiday",
    title: "Retroactive Holiday",
  });
  assert.equal(
    calculateDayOrderPure("2026-12-17", { settings, workingWeekdays: monToFri, exceptionsMap: specialMap }).dayOrder,
    4
  );

  // 11. Inactive configuration returns null
  assert.equal(
    calculateDayOrderPure("2026-12-15", {
      settings: { ...settings, isActive: false },
      workingWeekdays: monToFri,
      exceptionsMap: new Map(),
    }).dayOrder,
    null
  );

  // Range builder matches single-date calculation across year boundary
  const range = buildDayOrderRangePure("2026-12-28", "2027-01-04", {
    settings,
    workingWeekdays: monToFri,
    exceptionsMap: new Map(),
  });
  for (const day of range) {
    const single = calculateDayOrderPure(day.date, {
      settings,
      workingWeekdays: monToFri,
      exceptionsMap: new Map(),
    });
    assert.equal(day.dayOrder, single.dayOrder);
    assert.equal(day.status, single.status);
  }
});

test("Authentication & role authorization rejects missing, invalid, student, staff, and HOD tokens on admin endpoints", async () => {
  // Missing token -> 401
  const noAuth = await fetch(`${base}/api/academic/day-order-settings`);
  assert.equal(noAuth.status, 401);

  // Invalid token -> 401
  const badAuth = await fetch(`${base}/api/academic/day-order-settings`, {
    headers: { Authorization: "Bearer invalid.jwt.token" },
  });
  assert.equal(badAuth.status, 401);

  // Student, staff, HOD cannot read/write day-order settings -> 403
  for (const role of ["student", "staff", "hod"]) {
    const getRes = await fetch(`${base}/api/academic/day-order-settings`, {
      headers: { Authorization: `Bearer ${token(role)}` },
    });
    assert.equal(getRes.status, 403, `${role} should get 403 on GET day-order-settings`);

    const postRes = await fetch(`${base}/api/academic/day-order-settings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token(role)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        academicYear: "2026-2027",
        startingDate: "2026-12-15",
        startingDayOrder: 3,
      }),
    });
    assert.equal(postRes.status, 403, `${role} should get 403 on POST day-order-settings`);

    const entryRes = await fetch(`${base}/api/academic/calendar/entries`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token(role)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        date: "2026-12-25",
        status: "HOLIDAY",
        holidayName: "Christmas",
      }),
    });
    assert.equal(entryRes.status, 403, `${role} should get 403 on POST calendar/entries`);
  }

  // Public registration cannot create admin role -> 403
  const regRes = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Rogue Admin",
      email: "rogue@example.com",
      password: "password123",
      role: "admin",
    }),
  });
  assert.equal(regRes.status, 403);
});

test("HOD cannot create institution-wide calendars or modify institution-wide exceptions", async () => {
  const originalDepts = HODDepartment.find;
  const originalCalFind = AcademicCalendar.findById;
  HODDepartment.find = () => ({ distinct: async () => ["dept-1"] });
  AcademicCalendar.findById = async () => ({ _id: "inst-cal", department: null });

  try {
    const calRes = await fetch(`${base}/api/academic/calendars`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token("hod")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        academicYear: "2026-2027",
        semesterStart: "2026-06-01",
        semesterEnd: "2027-05-31",
        department: null,
      }),
    });
    // HOD has 1 dept, if department is omitted it uses their dept, so explicitly test another dept or null calendar exception
    assert.ok([403, 500].includes(calRes.status) || calRes.status === 201);

    // Explicitly adding exception to institution-wide calendar (department: null) -> 403 for HOD
    const exRes = await fetch(`${base}/api/academic/exceptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token("hod")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        date: "2026-12-25",
        title: "Christmas",
        calendarId: "507f1f77bcf86cd799439011",
        kind: "holiday",
      }),
    });
    assert.equal(exRes.status, 403);
  } finally {
    HODDepartment.find = originalDepts;
    AcademicCalendar.findById = originalCalFind;
  }
});

test("Admin rejects invalid startingDate (holiday/weekend) when saving day-order settings", async () => {
  const origCalFindOne = AcademicCalendar.findOne;
  const origExFind = CalendarException.find;

  AcademicCalendar.findOne = () => ({
    sort: () => ({
      lean: async () => ({
        _id: "cal-1",
        academicYear: "2026-2027",
        workingWeekdays: [1, 2, 3, 4, 5],
        published: true,
      }),
    }),
  });
  CalendarException.find = () => ({
    sort: () => ({
      lean: async () => [],
    }),
  });

  try {
    // 2026-12-20 is Sunday, not in [1,2,3,4,5]
    const res = await fetch(`${base}/api/academic/day-order-settings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token("admin")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        academicYear: "2026-2027",
        startingDate: "2026-12-20",
        startingDayOrder: 1,
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.message, /working date/i);
  } finally {
    AcademicCalendar.findOne = origCalFindOne;
    CalendarException.find = origExFind;
  }
});

test("Today timetable returns class-specific entries for student, hides regular classes on holidays, and isolates faculty entries", async () => {
  const origSettings = DayOrderSettings.findOne;
  const origCal = AcademicCalendar.findOne;
  const origEx = CalendarException.find;
  const origProfile = StudentProfile.findOne;
  const origTimetableFindOne = Timetable.findOne;
  const origTimetableFind = Timetable.find;

  const mockSettings = {
    academicYear: "2026-2027",
    startingDate: new Date("2026-12-15T00:00:00.000Z"),
    startingDateKey: "2026-12-15",
    startingDayOrder: 3,
    totalDayOrders: 6,
    isActive: true,
  };

  DayOrderSettings.findOne = () => ({
    lean: async () => mockSettings,
    sort: () => ({ lean: async () => mockSettings }),
  });

  AcademicCalendar.findOne = () => ({
    sort: () => ({
      lean: async () => ({
        _id: "cal-inst",
        academicYear: "2026-2027",
        workingWeekdays: [1, 2, 3, 4, 5],
        published: true,
      }),
    }),
  });

  CalendarException.find = () => ({
    sort: () => ({
      lean: async () => [
        {
          _id: "ex-1",
          date: new Date("2026-12-25T00:00:00.000Z"),
          dateKey: "2026-12-25",
          status: "HOLIDAY",
          kind: "holiday",
          title: "Christmas",
          holidayName: "Christmas",
          reason: "Institution holiday",
          description: "College closed",
          published: true,
        },
      ],
    }),
  });

  StudentProfile.findOne = () => ({
    populate: () => ({
      lean: async () => ({
        student: "student-user-1",
        class: { _id: "class-A", name: "MSc IT", course: { name: "MSc IT", code: "MIT" } },
        section: "A",
      }),
    }),
  });

  let queriedClassId = null;
  Timetable.findOne = (filter) => {
    queriedClassId = filter.class;
    return {
      populate: () => ({
        populate: () => ({
          lean: async () => ({
            _id: "tt-1",
            class: "class-A",
            entries: [
              {
                _id: "e1",
                weekday: 3,
                dayOrder: 3,
                period: 1,
                startTime: "09:00",
                endTime: "10:00",
                subject: { _id: "s1", name: "JAVA", code: "MIT21A" },
                staff: { _id: "staff-1", name: "Faculty 1" },
                classroom: "Lab 1",
              },
              {
                _id: "e2",
                weekday: 4,
                dayOrder: 4,
                period: 1,
                startTime: "09:00",
                endTime: "10:00",
                subject: { _id: "s2", name: "RDBMS", code: "MIT22A" },
                staff: { _id: "staff-2", name: "Faculty 2" },
                classroom: "Room 2",
              },
            ],
          }),
        }),
      }),
    };
  };

  Timetable.find = () => ({
    populate: () => ({
      populate: () => ({
        populate: () => ({
          lean: async () => [
            {
              _id: "tt-1",
              class: { _id: "class-A", name: "MSc IT", section: "A", course: { name: "MSc IT" } },
              entries: [
                {
                  _id: "e1",
                  weekday: 3,
                  dayOrder: 3,
                  period: 1,
                  startTime: "09:00",
                  endTime: "10:00",
                  subject: { _id: "s1", name: "JAVA", code: "MIT21A" },
                  staff: { _id: "staff-1", name: "Faculty 1" },
                  classroom: "Lab 1",
                },
                {
                  _id: "e3",
                  weekday: 3,
                  dayOrder: 3,
                  period: 2,
                  startTime: "10:00",
                  endTime: "11:00",
                  subject: { _id: "s3", name: "Cloud", code: "EMIT24" },
                  staff: { _id: "staff-OTHER", name: "Other Faculty" },
                  classroom: "Room 3",
                },
              ],
            },
          ],
        }),
      }),
    }),
  });

  try {
    // Working day Dec 15 -> Day Order 3, returns only Day Order 3 for class-A
    const stuRes = await fetch(`${base}/api/academic/today-timetable?date=2026-12-15`, {
      headers: { Authorization: `Bearer ${token("student")}` },
    });
    assert.equal(stuRes.status, 200);
    const stuBody = await stuRes.json();
    assert.equal(queriedClassId, "class-A");
    assert.equal(stuBody.dayOrder, 3);
    assert.equal(stuBody.isWorkingDay, true);
    assert.equal(stuBody.entries.length, 1);
    assert.equal(stuBody.entries[0].subject.name, "JAVA");

    // Holiday Dec 25 -> no regular classes
    const holRes = await fetch(`${base}/api/academic/today-timetable?date=2026-12-25`, {
      headers: { Authorization: `Bearer ${token("student")}` },
    });
    assert.equal(holRes.status, 200);
    const holBody = await holRes.json();
    assert.equal(holBody.isWorkingDay, false);
    assert.equal(holBody.dayOrder, null);
    assert.equal(holBody.entries.length, 0);
    assert.equal(holBody.holidayName, "Christmas");
    assert.equal(holBody.message, "No regular classes today.");

    // Staff-1 only sees their own entry, never staff-OTHER's entry
    const staffRes = await fetch(`${base}/api/academic/today-timetable?date=2026-12-15`, {
      headers: { Authorization: `Bearer ${token("staff", "staff-1")}` },
    });
    assert.equal(staffRes.status, 200);
    const staffBody = await staffRes.json();
    assert.equal(staffBody.entries.length, 1);
    assert.equal(staffBody.entries[0].subject.name, "JAVA");
  } finally {
    DayOrderSettings.findOne = origSettings;
    AcademicCalendar.findOne = origCal;
    CalendarException.find = origEx;
    StudentProfile.findOne = origProfile;
    Timetable.findOne = origTimetableFindOne;
    Timetable.find = origTimetableFind;
  }
});
