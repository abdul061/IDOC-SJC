"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  getMyAssignments,
  StaffAssignment,
} from "@/services/staff/subjectAssignment.service";



export default function StaffSubjectsPage() {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("All Classes");
  const [statusFilter, setStatusFilter] = useState("All");

  const [assignments, setAssignments] = useState<
    StaffAssignment[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAssignments = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getMyAssignments();

        setAssignments(data);
      } catch (error) {
        console.error(
          "Failed to load subjects:",
          error
        );

        setError(
          error instanceof Error
            ? error.message
            : "Failed to load subjects"
        );
      } finally {
        setLoading(false);
      }
    };

    loadAssignments();
  }, []);

  const subjects = useMemo(() => {
    return assignments
      .filter(
        (assignment) =>
          assignment.isActive &&
          assignment.subject
      )
      .map((assignment) => assignment.subject);
  }, [assignments]);

  const subjectRows = useMemo(() => {
    return assignments
      .filter(
        (assignment) =>
          assignment.isActive &&
          assignment.subject
      )
      .map((assignment) => {
        const subject = assignment.subject;

        return {
          assignmentId: assignment._id,
          subject,
          className:
            subject.class?.name || "—",
          year: subject.year,
          semester: subject.semester,
        };
      });
  }, [assignments]);

  const filteredSubjects = useMemo(() => {
    return subjectRows.filter((row) => {
      const subject = row.subject;

      const searchValue =
        search.toLowerCase();

      const matchesSearch =
        subject.name
          .toLowerCase()
          .includes(searchValue) ||
        subject.code
          .toLowerCase()
          .includes(searchValue) ||
        row.className
          .toLowerCase()
          .includes(searchValue);

      const matchesClass =
        classFilter === "All Classes" ||
        row.className === classFilter;

      // We currently only know whether the
      // assignment is active.
      const status =
        subject.isActive
          ? "Active"
          : "Completed";

      const matchesStatus =
        statusFilter === "All" ||
        status === statusFilter;

      return (
        matchesSearch &&
        matchesClass &&
        matchesStatus
      );
    });
  }, [
    subjectRows,
    search,
    classFilter,
    statusFilter,
  ]);

  const activeSubjects = subjects.filter(
    (subject) => subject.isActive
  ).length;

  const classes = new Set(
    subjectRows
      .map((row) => row.className)
      .filter(Boolean)
  );

  const totalStudents = "—";
  return (
    <main
      className="
        min-h-screen
        bg-[#f7f7f5]
        text-[#111216]
        dark:bg-[#0c0d0f]
        dark:text-white
      "
    >
      {error && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
          {error}
        </div>
      )}
      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">

        {/* HERO */}

        <section
          className="
            rounded-[30px]
            bg-[#171717]
            p-7 text-white
            dark:bg-[#18191c]
            md:p-9
          "
        >
          <div
            className="
              flex flex-col justify-between gap-8
              lg:flex-row lg:items-end
            "
          >
            <div>

              <div
                className="
                  mb-4 inline-flex items-center gap-2
                  rounded-full border border-white/10
                  bg-white/[0.06]
                  px-3 py-1.5
                  text-[9px] font-semibold uppercase
                  tracking-[0.16em] text-white/55
                "
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                Faculty workspace
              </div>

              <h2
                className="
                  text-3xl font-bold tracking-[-0.05em]
                  md:text-5xl
                "
              >
                Subjects you teach.
              </h2>

              <p
                className="
                  mt-3 max-w-xl text-sm leading-6 text-white/40
                "
              >
                Manage your assigned subjects, monitor
                teaching progress and access your classes
                from one place.
              </p>

            </div>

            <div className="flex gap-8">

              <div>
                <p className="text-3xl font-bold">
                  {subjects.length}
                </p>

                <p className="mt-1 text-[9px] uppercase tracking-wider text-white/30">
                  Subjects
                </p>
              </div>

              <div>
                <p className="text-3xl font-bold">
                  {activeSubjects}
                </p>

                <p className="mt-1 text-[9px] uppercase tracking-wider text-white/30">
                  Active
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* SUMMARY */}

        <section className="mt-5 grid gap-3 sm:grid-cols-3">

          <SummaryCard
            label="Assigned subjects"
            value={subjects.length.toString()}
            description="Across your department"
          />

          <SummaryCard
            label="Classes"
            value={classes.size.toString()}
            description="Classes assigned"
          />

          <SummaryCard
            label="Students"
            value={totalStudents.toString()}
            description="Across assigned classes"
          />

        </section>

        {/* FILTERS */}

        <section className="mt-9">

          <div
            className="
              flex flex-col justify-between gap-4
              lg:flex-row lg:items-end
            "
          >

            <div>
              <p
                className="
                  text-[9px] font-semibold uppercase
                  tracking-[0.18em]
                  text-black/25
                  dark:text-white/25
                "
              >
                Teaching assignments
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Assigned subjects
              </h2>
            </div>

            <div
              className="
                flex flex-col gap-2
                sm:flex-row
              "
            >

              {/* SEARCH */}

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search subject..."
                className="
                  h-10 w-full rounded-xl
                  border border-black/[0.07]
                  bg-white px-4
                  text-[10px] outline-none
                  placeholder:text-black/25
                  focus:border-black/20
                  dark:border-white/[0.07]
                  dark:bg-[#151619]
                  dark:placeholder:text-white/20
                  dark:focus:border-white/20
                  sm:w-[190px]
                "
              />

              {/* CLASS */}

              <select
                value={classFilter}
                onChange={(e) =>
                  setClassFilter(e.target.value)
                }
                className="
                  h-10 rounded-xl
                  border border-black/[0.07]
                  bg-white px-3
                  text-[10px] outline-none
                  dark:border-white/[0.07]
                  dark:bg-[#151619]
                "
              >
                <option>All Classes</option>

                {Array.from(classes).map((className) => (
                  <option
                    key={className}
                    value={className}
                  >
                    {className}
                  </option>
                ))}
              </select>

              {/* STATUS */}

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value)
                }
                className="
                  h-10 rounded-xl
                  border border-black/[0.07]
                  bg-white px-3
                  text-[10px] outline-none
                  dark:border-white/[0.07]
                  dark:bg-[#151619]
                "
              >
                <option value="All">
                  All Status
                </option>

                <option value="Active">
                  Active
                </option>

                <option value="Completed">
                  Completed
                </option>
              </select>

            </div>

          </div>

        </section>

        {/* SUBJECT LIST */}

        <section className="mt-4 space-y-3">

          {filteredSubjects.length === 0 ? (

            <div
              className="
                rounded-[25px]
                border border-dashed
                border-black/[0.12]
                p-12 text-center
                dark:border-white/[0.12]
              "
            >
              <p className="text-2xl">
                ◇
              </p>

              <h3 className="mt-3 text-sm font-semibold">
                No subjects found
              </h3>

              <p
                className="
                  mt-1 text-xs
                  text-black/30
                  dark:text-white/30
                "
              >
                Try changing your search or filters.
              </p>
            </div>

          ) : (

            filteredSubjects.map((row) => {

              const subject = row.subject;

              const progress = 0;

              return (
                <article
                  key={subject._id}
                  className="
                    rounded-[25px]
                    border border-black/[0.07]
                    bg-white p-5
                    transition hover:shadow-sm
                    dark:border-white/[0.07]
                    dark:bg-[#151619]
                    md:p-6
                  "
                >

                  <div
                    className="
                      flex flex-col gap-6
                      xl:flex-row xl:items-center
                    "
                  >

                    {/* SUBJECT */}

                    <div className="flex min-w-0 flex-1 items-center gap-4">

                      <div
                        className="
                          flex h-12 w-12 shrink-0
                          items-center justify-center
                          rounded-2xl
                          bg-black text-[9px]
                          font-bold text-white
                          dark:bg-white dark:text-black
                        "
                      >
                        {subject.code.slice(-3)}
                      </div>

                      <div className="min-w-0">

                        <div className="flex flex-wrap items-center gap-2">

                          <h3 className="text-sm font-bold">
                            {subject.name}
                          </h3>

                          <span
                            className={`
                              rounded-full px-2 py-1
                              text-[8px] font-semibold
                              ${subject.isActive
                                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                                : "bg-black/[0.05] text-black/35 dark:bg-white/[0.06] dark:text-white/35"
                              }
                            `}
                          >
                            {subject.isActive ? "Active" : "Completed"}
                          </span>

                        </div>

                        <p
                          className="
                            mt-1 text-[10px]
                            text-black/30
                            dark:text-white/30
                          "
                        >
                          {subject.code}
                        </p>

                      </div>

                    </div>

                    {/* CLASS */}

                    <div className="min-w-[110px]">

                      <p
                        className="
                          text-[8px] uppercase
                          tracking-[0.15em]
                          text-black/25
                          dark:text-white/25
                        "
                      >
                        Class
                      </p>

                      <p className="mt-1 text-xs font-semibold">
                        {row.className}
                      </p>

                      <p
                        className="
                          mt-0.5 text-[9px]
                          text-black/30
                          dark:text-white/30
                        "
                      >
                        {subject.year}
                      </p>

                    </div>

                    {/* SEMESTER */}

                    <div className="min-w-[120px]">

                      <p
                        className="
                          text-[8px] uppercase
                          tracking-[0.15em]
                          text-black/25
                          dark:text-white/25
                        "
                      >
                        Semester
                      </p>

                      <p className="mt-1 text-xs font-semibold">
                        {subject.semester}
                      </p>

                    </div>

                    {/* STUDENTS */}

                    <div className="min-w-[90px]">

                      <p
                        className="
                          text-[8px] uppercase
                          tracking-[0.15em]
                          text-black/25
                          dark:text-white/25
                        "
                      >
                        Students
                      </p>

                      <p className="mt-1 text-xs font-semibold">
                        {""}
                      </p>

                    </div>

                    {/* PROGRESS */}

                    <div className="w-full xl:w-[180px]">

                      <div className="mb-2 flex items-center justify-between">

                        <p
                          className="
                            text-[8px] uppercase
                            tracking-[0.15em]
                            text-black/25
                            dark:text-white/25
                          "
                        >
                          Teaching progress
                        </p>

                        <span className="text-[10px] font-bold">
                          {progress}%
                        </span>

                      </div>

                      <div
                        className="
                          h-1.5 overflow-hidden rounded-full
                          bg-black/[0.06]
                          dark:bg-white/[0.08]
                        "
                      >
                        <div
                          className="
                            h-full rounded-full
                            bg-black
                            dark:bg-white
                          "
                          style={{
                            width: `${progress}%`,
                          }}
                        />
                      </div>

                      <p
                        className="
                          mt-1 text-[8px]
                          text-black/25
                          dark:text-white/25
                        "
                      >
                        Syllabus progress will appear here
                      </p>

                    </div>

                    {/* ACTION */}

                    <Link
                      href={`/staff/subjects/${subject._id}`}
                      className="
    inline-flex items-center justify-center
    rounded-xl
    bg-black/[0.05]
    px-4 py-2.5
    text-[9px] font-semibold
    transition
    hover:bg-black
    hover:text-white
    dark:bg-white/[0.06]
    dark:hover:bg-white
    dark:hover:text-black
  "
                    >
                      Open
                    </Link>

                  </div>

                </article>
              );
            })

          )}

        </section>

      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div
      className="
        rounded-[22px]
        border border-black/[0.07]
        bg-white p-5
        dark:border-white/[0.07]
        dark:bg-[#151619]
      "
    >
      <p
        className="
          text-[8px] font-semibold uppercase
          tracking-[0.16em]
          text-black/25
          dark:text-white/25
        "
      >
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold tracking-tight">
        {value}
      </p>

      <p
        className="
          mt-1 text-[9px]
          text-black/30
          dark:text-white/30
        "
      >
        {description}
      </p>
    </div>
  );
}