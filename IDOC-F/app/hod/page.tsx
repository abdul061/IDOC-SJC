"use client";

import { useState, useEffect } from "react";
import HODSidebar from "../components/hod/HODSideBar";
import {
  getSubjects,
  Subject,
} from "@/services/hod/subjects.service";
import {
  getHodClasses,
  HodClass,
} from "@/services/hod/class.service";
import {
  getCourses,
  createCourse,
  Course,
} from "@/services/hod/course.service";
import HodAcademicOverview from "@/components/academic/HodAcademicOverview";

export default function HODPage() {
  //creating interface for staff activity
  interface Staff {
  _id: string;
  name: string;
  email?: string;
  role?: string;

  //temprory fix
    subjects?: number;
  content?: number;
  status?: string;
}

const [staff, setStaff] = useState<Staff[]>([]);

  const [activeTab, setActiveTab] = useState("Overview");
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [classes, setClasses] = useState<HodClass[]>([]);
  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [durationYears, setDurationYears] = useState("");

  const [creatingCourse, setCreatingCourse] = useState(false);

  const [courseError, setCourseError] = useState<string | null>(null);

  //Total studensts strength 
  const totalClasses = classes.length;

  const totalStudents = classes.reduce(
    (total, item) => total + (item.strength ?? 0),
    0
  );

  const assignedMentors = classes.filter(
    (item) => item.mentor
  ).length;

  const mentorCoverage =
    totalClasses > 0
      ? Math.round(
        (assignedMentors / totalClasses) * 100
      )
      : 0;

  const classesWithoutMentor = classes.filter(
    (item) => !item.mentor
  );
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [coursesData, subjectsData, classesData] =
          await Promise.all([
            getCourses(),
            getSubjects(),
            getHodClasses(),
          ]);

        setCourses(coursesData);
        setSubjects(subjectsData);
        setClasses(classesData);
      } catch (error) {
        console.error(
          "Failed to load dashboard data:",
          error
        );
      }
    };

    loadDashboardData();
  }, []);

  const handleCreateCourse = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setCreatingCourse(true);
      setCourseError(null);

      if (
        !courseName.trim() ||
        !courseCode.trim() ||
        !durationYears
      ) {
        setCourseError(
          "Name, code and duration are required."
        );
        return;
      }

      const course = await createCourse({
        name: courseName.trim(),
        code: courseCode.trim().toUpperCase(),
        description: courseDescription.trim(),
        durationYears: Number(durationYears),
      });

      // Add the new course immediately
      setCourses((previous) => [
        ...previous,
        course,
      ]);

      // Reset form
      setCourseName("");
      setCourseCode("");
      setCourseDescription("");
      setDurationYears("");

      // Close modal
      setIsCreateCourseOpen(false);
    } catch (error) {
      console.error(
        "Create course error:",
        error
      );

      setCourseError(
        error instanceof Error
          ? error.message
          : "Failed to create course"
      );
    } finally {
      setCreatingCourse(false);
    }
  };
  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f4f5f7] text-[#17181c]">
      <div className="flex min-h-screen w-full">


        {/* MAIN */}
        <section className="min-w-0 flex-1">

          {/* TOP BAR */}
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

            <div>

              <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/30">
                Academic administration
              </p>

              <h1 className="mt-1 text-sm font-semibold">
                Department overview
              </h1>

            </div>

            <div className="flex items-center gap-2">

              <button className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs font-medium shadow-sm sm:block">
                Search ⌘K
              </button>

              <button className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white">
                ♧
              </button>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">
                H
              </div>

            </div>

          </header>

          {/* CONTENT */}
          <div className="mx-auto w-full max-w-[1450px] min-w-0 p-5 md:p-10">

            {/* HERO */}
            <section className="mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end">

              <div>

                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                  Academic year 2026–27

                </div>

                <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
                  Department at a glance
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40">
                  Monitor classes, staff activity, academic progress and
                  teaching content from one place.
                </p>

              </div>

              <button
                onClick={() => {
                  setCourseError(null);
                  setIsCreateCourseOpen(true);
                }}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-xs font-semibold text-white transition hover:-translate-y-0.5"
              >
                + Add new course
              </button>

            </section>

            {/* OVERVIEW STATS */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

              {[
                ["6", "Active classes", "↗"],
                ["42", "Staff members", "♙"],
                ["18", "Subjects", "◇"],
                ["122", "Topics", "≡"],
                ["78%", "Overall progress", "◒"],
              ].map(([value, label, icon]) => (

                <div
                  key={label}
                  className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                >

                  <div className="flex items-start justify-between">

                    <span className="text-2xl font-bold tracking-[-0.04em]">
                      {value}
                    </span>

                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.035] text-xs text-black/40">
                      {icon}
                    </span>

                  </div>

                  <p className="mt-3 text-xs text-black/40">
                    {label}
                  </p>

                </div>

              ))}

            </section>

            <HodAcademicOverview />

            {/* PERFORMANCE */}
            <section className="mt-8 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

                <div>

                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                    Class performance
                  </p>

                  <h2 className="mt-2 text-xl font-semibold tracking-tight">
                    How are your classes doing?
                  </h2>

                </div>

                <button className="text-xs font-medium text-black/35 hover:text-black">
                  Detailed report →
                </button>

              </div>

              <div className="mt-7 overflow-x-auto">

                <table className="w-full min-w-[700px] border-collapse">

                  <thead>

                    <tr className="border-b border-black/[0.06] text-left">

                      <th className="pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/25">
                        Class
                      </th>

                      <th className="pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/25">
                        Students
                      </th>

                      {/* <th className="pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/25">
                        Progress
                      </th> */}

                      <th className="pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/25">
                        Mentor
                      </th>

                      {/* <th className="pb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-black/25">
                        Activity
                      </th> */}

                    </tr>

                  </thead>

                  <tbody>

                    {classes.map((item) => (

                      <tr
                        key={item.name}
                        className="border-b border-black/[0.05] last:border-0"
                      >

                        <td className="py-4">

                          <p className="text-xs font-semibold">
                            {item.name}
                          </p>

                          <p className="mt-1 text-[10px] text-black/30">
                            {item.semester}
                          </p>

                        </td>

                        <td className="py-4 text-xs text-black/50">
                          {item.strength ?? 0}
                        </td>

                        {/* <td className="py-4">

                          <div className="flex items-center gap-3">

                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.06]">

                              <div
                                className="h-full rounded-full bg-black"
                                style={{
                                  width: `${item.progress}%`,
                                }}
                              />

                            </div>

                            <span className="text-xs font-semibold">
                              {item.progress}%
                            </span>

                          </div>

                        </td> */}

                        <td className="py-4 text-xs text-black/50">
                          {item.mentor ?? "Not assigned"}
                        </td>

                        {/* <td className="py-4">

                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${item.activity === "High"
                              ? "bg-emerald-50 text-emerald-600"
                              : item.activity === "Medium"
                                ? "bg-amber-50 text-amber-600"
                                : "bg-red-50 text-red-600"
                              }`}
                          >
                            {item.activity}
                          </span>

                        </td> */}

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </section>

            {/* MAIN GRID */}
            <div className="mt-8 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">

              {/* STUDENT ACTIVITY */}
              <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

                <div className="flex items-start justify-between">

                  <div>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                      Student activity
                    </p>

                    <h2 className="mt-2 text-xl font-semibold tracking-tight">
                      Learning engagement
                    </h2>

                  </div>

                  <button className="text-xs font-medium text-black/35">
                    Last 30 days
                  </button>

                </div>

                <div className="mt-7 grid gap-4 sm:grid-cols-3">

                  <div className="mt-7 grid gap-4 sm:grid-cols-3">

                    <div className="rounded-2xl bg-[#f7f7f8] p-5">
                      <p className="text-2xl font-bold tracking-[-0.04em]">
                        {totalStudents}
                      </p>

                      <p className="mt-2 text-xs text-black/40">
                        Total students
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f7f7f8] p-5">
                      <p className="text-2xl font-bold tracking-[-0.04em]">
                        {totalClasses}
                      </p>

                      <p className="mt-2 text-xs text-black/40">
                        Total classes
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f7f7f8] p-5">
                      <p className="text-2xl font-bold tracking-[-0.04em]">
                        {mentorCoverage}%
                      </p>

                      <p className="mt-2 text-xs text-black/40">
                        Mentor coverage
                      </p>
                    </div>

                  </div>

                </div>

                {/* ACTIVITY GRAPH */}
                <div className="mt-7">

                  <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                    Students by class
                  </p>

                  <div className="space-y-4">

                    {classes.length === 0 ? (
                      <div className="rounded-2xl bg-[#fafafa] p-5 text-center">
                        <p className="text-xs text-black/40">
                          No classes available
                        </p>
                      </div>
                    ) : (
                      classes.map((item) => {

                        const students = item.strength ?? 0;

                        const percentage =
                          totalStudents > 0
                            ? Math.round(
                              (students / totalStudents) * 100
                            )
                            : 0;

                        return (
                          <div key={item._id}>

                            <div className="mb-2 flex items-center justify-between">

                              <span className="text-xs font-medium">
                                {item.name}
                              </span>

                              <span className="text-[10px] text-black/40">
                                {students} students
                              </span>

                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-black/[0.06]">

                              <div
                                className="h-full rounded-full bg-black transition-all"
                                style={{
                                  width: `${percentage}%`,
                                }}
                              />

                            </div>

                          </div>
                        );
                      })
                    )}

                  </div>

                </div>

              </section>

              {/* ATTENTION */}
              <section className="rounded-[28px] border border-orange-500/10 bg-orange-50 p-6 md:p-7">

                <div className="flex items-start justify-between">

                  <div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      !
                    </div>

                    <h2 className="mt-5 text-xl font-bold tracking-tight text-orange-950">
                      Needs attention
                    </h2>

                    <p className="mt-2 text-xs leading-5 text-orange-950/45">
                      A few areas may need your attention this week.
                    </p>

                  </div>

                  <span className="rounded-full bg-white/60 px-2.5 py-1 text-[10px] font-semibold text-orange-600">
                    {classesWithoutMentor.length}
                  </span>

                </div>

                <div className="mt-7 space-y-2">

                  <div className="mt-7 space-y-2">

                    {classesWithoutMentor.length === 0 ? (

                      <div className="rounded-2xl bg-white/60 p-4">

                        <p className="text-xs font-semibold text-orange-950">
                          Everything looks good
                        </p>

                        <p className="mt-1 text-[10px] text-orange-950/40">
                          All classes currently have mentors assigned.
                        </p>

                      </div>

                    ) : (

                      classesWithoutMentor.map((item) => (

                        <button
                          key={item._id}
                          className="flex w-full items-center gap-3 rounded-2xl bg-white/60 p-3 text-left transition hover:bg-white"
                        >

                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-[10px] text-orange-600">
                            !
                          </span>

                          <div className="min-w-0 flex-1">

                            <p className="text-xs font-semibold text-orange-950">
                              {item.name}
                            </p>

                            <p className="mt-1 truncate text-[10px] text-orange-950/40">
                              Mentor not assigned
                            </p>

                          </div>

                          <span className="text-xs text-orange-950/30">
                            →
                          </span>

                        </button>

                      ))

                    )}

                  </div>

                </div>

              </section>

            </div>

            {/* SUBJECTS + STAFF */}
            <div className="mt-8 grid gap-6 xl:grid-cols-2">

              {/* SUBJECTS */}
              <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                      Academic structure
                    </p>

                    <h2 className="mt-2 text-xl font-semibold">
                      Subjects
                    </h2>

                  </div>

                  <button className="rounded-xl bg-black px-3 py-2 text-[10px] font-semibold text-white">
                    + Add
                  </button>

                </div>

                <div className="mt-6 space-y-2">

                  {subjects.length === 0 ? (
                    <div className="rounded-2xl bg-[#fafafa] p-5 text-center">
                      <p className="text-xs font-medium">
                        No subjects found
                      </p>

                      <p className="mt-1 text-[10px] text-black/40">
                        No subjects have been added yet.
                      </p>
                    </div>
                  ) : (
                    subjects.map((subject) => (

                      <div
                        key={subject._id}
                        className="flex items-center gap-4 rounded-2xl border border-black/[0.05] p-4"
                      >

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[10px] font-bold text-violet-600">
                          {subject.code}
                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="text-xs font-semibold">
                            {subject.name}
                          </p>

                          <p className="mt-1 text-[10px] text-black/30">
                            {subject.code}
                          </p>

                        </div>

                        <div className="hidden text-right sm:block">

                          <p className="text-xs font-semibold">
                            {subject.credits ?? '-'}
                          </p>

                          <p className="mt-1 text-[9px] text-black/25">
                            Credits
                          </p>

                        </div>

                        <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/[0.04] text-xs transition hover:bg-black hover:text-white">
                          →
                        </button>

                      </div>

                    ))
                  )}

                </div>

              </section>

              {/* STAFF */}
              <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                      Staff management
                    </p>

                    <h2 className="mt-2 text-xl font-semibold">
                      Staff activity
                    </h2>

                  </div>

                  <button className="text-xs font-medium text-black/35 hover:text-black">
                    Manage staff →
                  </button>

                </div>

                <div className="mt-6 overflow-x-auto">

                  <table className="w-full min-w-[500px]">

                    <thead>

                      <tr className="border-b border-black/[0.06] text-left">

                        <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                          Staff
                        </th>

                        <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                          Subjects
                        </th>

                        <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                          Content
                        </th>

                        <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                          Status
                        </th>

                      </tr>

                    </thead>

                    <tbody>

                      {staff.map((person) => (

                        <tr
                          key={person.name}
                          className="border-b border-black/[0.05] last:border-0"
                        >

                          <td className="py-4">

                            <p className="text-xs font-semibold">
                              {person.name}
                            </p>

                            <p className="mt-1 text-[9px] text-black/25">
                              {person.role}
                            </p>

                          </td>

                          <td className="py-4 text-xs text-black/45">
                            {person.subjects}
                          </td>

                          <td className="py-4">

                            <div className="flex items-center gap-2">

                              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-black/[0.06]">

                                <div
                                  className="h-full rounded-full bg-black"
                                  style={{
                                    width: `${person.content}%`,
                                  }}
                                />

                              </div>

                              <span className="text-[10px] font-semibold">
                                {person.content}%
                              </span>

                            </div>

                          </td>

                          <td className="py-4">

                            <span
                              className={`whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold ${person.status === "Active"
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-orange-50 text-orange-600"
                                }`}
                            >
                              {person.status}
                            </span>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </section>

            </div>

            {/* BOTTOM GRID */}
            <div className="mt-8 grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">

              {/* TEACHING PROGRESS */}
              <section className="rounded-[28px] border border-black/[0.06] bg-[#111216] p-6 text-white md:p-7">

                <div className="flex items-start justify-between">

                  <div>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/30">
                      AI teaching studio
                    </p>

                    <h2 className="mt-2 text-xl font-semibold">
                      Teaching plan progress
                    </h2>

                  </div>

                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xs">
                    ✦
                  </span>

                </div>

                <div className="mt-7 space-y-6">

                  {[
                    ["Data Structures", 86],
                    ["Database Systems", 72],
                    ["Computer Networks", 54],
                  ].map(([name, value]) => (

                    <div key={name}>

                      <div className="mb-2 flex justify-between">

                        <span className="text-xs text-white/60">
                          {name}
                        </span>

                        <span className="text-xs font-semibold">
                          {value}%
                        </span>

                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">

                        <div
                          className="h-full rounded-full bg-white"
                          style={{
                            width: `${value}%`,
                          }}
                        />

                      </div>

                    </div>

                  ))}

                </div>

                <button className="mt-8 w-full rounded-xl bg-white/10 py-3 text-xs font-medium transition hover:bg-white hover:text-black">
                  View teaching analytics →
                </button>

              </section>

              {/* RECENT ACTIVITY */}
              <section className="rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                      Live feed
                    </p>

                    <h2 className="mt-2 text-xl font-semibold">
                      Recent activity
                    </h2>

                  </div>

                  <button className="text-xs font-medium text-black/30">
                    View all →
                  </button>

                </div>

                {/* <div className="mt-6">

                  {activities.map((activity) => (

                    <div
                      key={activity.title}
                      className="flex gap-4 border-b border-black/[0.05] py-4 first:pt-0 last:border-0"
                    >

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.04] text-xs">
                        {activity.icon}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-xs font-semibold">
                          {activity.title}
                        </p>

                        <p className="mt-1 text-[10px] text-black/35">
                          {activity.subject}
                        </p>

                      </div>

                      <span className="shrink-0 text-[9px] text-black/25">
                        {activity.time}
                      </span>

                    </div>

                  ))}

                </div> */}

              </section>

            </div>

          </div>

        </section>
      </div>

      {isCreateCourseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-md">

          <div className="w-full max-w-lg rounded-3xl border border-black/[0.06] bg-white p-7 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight">
                  Create new course
                </h3>

                <p className="mt-1 text-xs leading-5 text-black/40">
                  Add a new academic course.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setIsCreateCourseOpen(false)
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl text-black/40 hover:bg-black/5"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreateCourse}
              className="space-y-4"
            >

              {/* COURSE NAME */}
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Course name
                </label>

                <input
                  type="text"
                  placeholder="MSc IT"
                  value={courseName}
                  onChange={(e) =>
                    setCourseName(e.target.value)
                  }
                  className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none focus:border-black/30"
                />
              </div>

              {/* COURSE CODE */}
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Course code
                </label>

                <input
                  type="text"
                  placeholder="MSCIT"
                  value={courseCode}
                  onChange={(e) =>
                    setCourseCode(
                      e.target.value.toUpperCase()
                    )
                  }
                  className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm uppercase outline-none focus:border-black/30"
                />
              </div>

              {/* DURATION */}
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Duration
                </label>

                <select
                  value={durationYears}
                  onChange={(e) =>
                    setDurationYears(e.target.value)
                  }
                  className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none"
                >
                  <option value="">
                    Select duration
                  </option>

                  <option value="1">1 Year</option>
                  <option value="2">2 Years</option>
                  <option value="3">3 Years</option>
                  <option value="4">4 Years</option>
                </select>
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Description
                </label>

                <textarea
                  rows={4}
                  placeholder="Course description..."
                  value={courseDescription}
                  onChange={(e) =>
                    setCourseDescription(
                      e.target.value
                    )
                  }
                  className="w-full resize-none rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none focus:border-black/30"
                />
              </div>

              {courseError && (
                <p className="text-xs text-red-500">
                  {courseError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-3">

                <button
                  type="button"
                  onClick={() =>
                    setIsCreateCourseOpen(false)
                  }
                  className="rounded-xl px-4 py-2.5 text-xs font-medium text-black/50 hover:bg-black/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creatingCourse}
                  className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {creatingCourse
                    ? "Creating..."
                    : "Create course"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}
    </main>
  );
}