"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  getStudentSubjects,
  StudentSubject,
} from "@/services/studentSubject.service";
import {
  getMyStudentProfile,
  getStudentClasses,
  saveStudentProfile,
  type StudentClass,

} from "@/services/student/studentProfile.service";

export default function MySubjectsPage() {
  const [showProfileModal, setShowProfileModal] =
    useState(false);

  const [classes, setClasses] =
    useState<StudentClass[]>([]);

  const [selectedClassId, setSelectedClassId] =
    useState("");

  const [selectedYear, setSelectedYear] =
    useState<number | null>(null);

  const [selectedSemester, setSelectedSemester] =
    useState<number | null>(null);

  const [savingProfile, setSavingProfile] =
    useState(false);
  const [subjects, setSubjects] = useState<StudentSubject[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [year, setYear] = useState("All Years");
  const [semester, setSemester] = useState("All Semesters");
  const [status, setStatus] = useState("Current Subjects");


  useEffect(() => {
    const checkStudentProfile = async () => {
      try {
        const response = await getMyStudentProfile();

        console.log(
          "STUDENT PROFILE RESPONSE:",
          response
        );

if (response.profile) {
  const classId =
    typeof response.profile.class === "string"
      ? response.profile.class
      : response.profile.class?._id;

  setSelectedClassId(classId || "");
  setSelectedYear(response.profile.year);
  setSelectedSemester(response.profile.semester);

  setShowProfileModal(false);

  // IMPORTANT: Load subjects for existing profile
  await loadSubjects();

  return;
}

        // No profile
        console.log("NO STUDENT PROFILE — OPENING MODAL");

        const classesResponse =
          await getStudentClasses();

        setClasses(
          classesResponse.classes || []
        );

        setShowProfileModal(true);

      } catch (error) {
        console.error(
          "Student profile check failed:",
          error
        );

        // IMPORTANT:
        // If profile doesn't exist, still try
        // to load classes and open the modal.

        try {
          const classesResponse =
            await getStudentClasses();

          console.log(
            "CLASSES RESPONSE:",
            classesResponse
          );

          setClasses(
            classesResponse.classes || []
          );

        } catch (classError) {
          console.error(
            "Classes request failed:",
            classError
          );

          // Even if classes API is broken,
          // open the modal so we can see it.
          setClasses([]);
        }

        setShowProfileModal(true);
      }
    };

    checkStudentProfile();
  }, []);


const handleSaveProfile = async () => {
  console.log("SAVE VALUES:", {
    selectedClassId,
    selectedYear,
    selectedSemester,
  });

  if (!selectedClassId) {
    alert("Please select a class.");
    return;
  }

  if (selectedYear === null) {
    alert("Please select a year.");
    return;
  }

  if (selectedSemester === null) {
    alert("Please select a semester.");
    return;
  }

  try {
    setSavingProfile(true);

    await saveStudentProfile({
      classId: selectedClassId,
      year: selectedYear,
      semester: selectedSemester,
    });

    setShowProfileModal(false);

    await loadSubjects();
  } catch (error) {
    console.error(
      "Failed to save student profile:",
      error
    );

    alert(
      error instanceof Error
        ? error.message
        : "Failed to save academic profile"
    );
  } finally {
    setSavingProfile(false);
  }
};
  const years = [
    "All Years",
    "1st Year",
    "2nd Year",
    "3rd Year",
  ];

  const semesters = [
    "All Semesters",
    "Semester 1",
    "Semester 2",
    "Semester 3",
    "Semester 4",
    "Semester 5",
    "Semester 6",
  ];

  const statuses = [
    "Current Subjects",
  ];
  const loadSubjects = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getStudentSubjects();

      console.log(
        "STUDENT SUBJECTS:",
        data
      );

      setSubjects(data);
      console.log("Saved data", subjects)
    } catch (error) {
      console.error(
        "Failed to load student subjects:",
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
const filteredSubjects = useMemo(() => {
  return subjects.filter((subject) => {
    const yearMatch =
      year === "All Years" ||
      Number(subject.year) ===
        Number(year.replace(/\D/g, ""));

    const semesterMatch =
      semester === "All Semesters" ||
      Number(subject.semester) ===
        Number(semester.replace(/\D/g, ""));

    return yearMatch && semesterMatch;
  });
}, [subjects, year, semester]);

const groupedSubjects = filteredSubjects.reduce(
  (groups, subject) => {
    const key = `Year ${subject.year} · Semester ${subject.semester}`;

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(subject);

    return groups;
  },
  {} as Record<string, StudentSubject[]>
);


  if (error) {
    return (
      <main className="min-h-screen bg-[#f7f7f5] dark:bg-[#0c0d0f]">
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h2 className="text-sm font-semibold">
              Failed to load subjects
            </h2>

            <p className="mt-2 text-xs text-red-500">
              {error}
            </p>
          </div>
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#151515] dark:bg-[#0c0d0f] dark:text-white">
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/30">
                Student setup
              </p>

              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                Complete your academic profile
              </h2>

              <p className="mt-2 text-xs leading-5 text-black/40">
                Select your class, year and semester
                so we can show the subjects assigned
                to you.
              </p>
            </div>

            {/* CLASS */}

            <div className="mt-7">

              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.15em] text-black/35">
                Class
              </p>

              <div className="grid grid-cols-2 gap-2">

                {classes.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      console.log("SELECTED CLASS:", item._id);
                      setSelectedClassId(item._id);
                    }}
                    className={`rounded-xl border px-4 py-3 text-left text-xs font-semibold transition ${selectedClassId === item._id
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-black/[0.07] bg-black/[0.02]"
                      }`}
                  >
                    {item.name}
                  </button>
                ))}

              </div>
            </div>

            {/* YEAR */}

            <div className="mt-6">

              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.15em] text-black/35">
                Year
              </p>

              <div className="flex gap-2">

                {[1, 2, 3].map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() =>
                      setSelectedYear(year)
                    }
                    className={`flex-1 rounded-xl border px-4 py-3 text-xs font-semibold transition ${selectedYear === year
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-black/[0.07] bg-black/[0.02] hover:bg-black/[0.05]"
                      }`}
                  >
                    Year {year}
                  </button>
                ))}

              </div>
            </div>

            {/* SEMESTER */}

            <div className="mt-6">

              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.15em] text-black/35">
                Semester
              </p>

              <div className="grid grid-cols-2 gap-2">

                {[1, 2, 3, 4, 5, 6].map(
                  (semester) => (
                    <button
                      key={semester}
                      type="button"
                      onClick={() =>
                        setSelectedSemester(
                          semester
                        )
                      }
                      className={`rounded-xl border px-4 py-3 text-xs font-semibold transition ${selectedSemester ===
                          semester
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-black/[0.07] bg-black/[0.02] hover:bg-black/[0.05]"
                        }`}
                    >
                      Semester {semester}
                    </button>
                  )
                )}

              </div>
            </div>

            {/* SAVE */}

            <button
              type="button"
              disabled={
                savingProfile ||
                !selectedClassId ||
                !selectedYear ||
                !selectedSemester
              }
              onClick={handleSaveProfile}
              className="mt-7 w-full rounded-2xl bg-black px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-30"
            >
              {savingProfile
                ? "Saving..."
                : "Save & Continue"}
            </button>

          </div>

        </div>
      )}
      {/* HEADER */}

      <header
        className="
          sticky top-0 z-30
          flex h-[72px]
          items-center justify-between
          border-b border-black/[0.07]
          bg-[#f7f7f5]/90
          px-5 backdrop-blur-xl
          dark:border-white/[0.07]
          dark:bg-[#0c0d0f]/90
          md:px-10
        "
      >
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-black/30 dark:text-white/30">
            Learning
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            My Subjects
          </h1>
        </div>

        <div className="flex items-center gap-3">

          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold">
              Student
            </p>

            <p className="text-[10px] text-black/30 dark:text-white/30">
              BCA · B
            </p>
          </div>

          <div
            className="
              flex h-9 w-9 items-center justify-center
              rounded-full bg-black text-xs font-bold text-white
              dark:bg-white dark:text-black
            "
          >
            S
          </div>

        </div>
      </header>

      {/* PAGE */}

      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">

        {/* HERO */}

        <section
          className="
            relative overflow-hidden
            rounded-[30px]
            bg-[#171717]
            px-6 py-8
            text-white
            md:px-9 md:py-10
            dark:bg-[#18191c]
          "
        >

          <div className="relative z-10 max-w-2xl">

            <div
              className="
                mb-5 inline-flex items-center gap-2
                rounded-full
                border border-white/10
                bg-white/[0.06]
                px-3 py-1.5
                text-[9px]
                font-semibold uppercase
                tracking-[0.15em]
                text-white/60
              "
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

              Academic record
            </div>

            <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-5xl">
              Your subjects.
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-white/45">
              Access your subjects, topics and learning progress
              across every academic year.
            </p>

          </div>

          {/* DECORATION */}

          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/[0.06]" />
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-white/[0.06]" />

        </section>

        {/* FILTER AREA */}

        <section
          className="
            mt-5
            rounded-[24px]
            border border-black/[0.07]
            bg-white
            p-4
            dark:border-white/[0.07]
            dark:bg-[#151619]
            md:p-5
          "
        >

          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
                Filter academic record
              </p>

              <p className="mt-1 text-xs text-black/40 dark:text-white/40">
                Find subjects from your current or previous semesters.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">

              {/* YEAR */}

              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="
                  min-w-[150px]
                  rounded-xl
                  border border-black/[0.07]
                  bg-[#f7f7f5]
                  px-3 py-2.5
                  text-xs font-medium
                  outline-none
                  dark:border-white/[0.07]
                  dark:bg-[#0d0e10]
                "
              >
                {years.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>

              {/* SEMESTER */}

              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="
                  min-w-[150px]
                  rounded-xl
                  border border-black/[0.07]
                  bg-[#f7f7f5]
                  px-3 py-2.5
                  text-xs font-medium
                  outline-none
                  dark:border-white/[0.07]
                  dark:bg-[#0d0e10]
                "
              >
                {semesters.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>

              {/* STATUS */}

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="
                  min-w-[170px]
                  rounded-xl
                  border border-black/[0.07]
                  bg-[#f7f7f5]
                  px-3 py-2.5
                  text-xs font-medium
                  outline-none
                  dark:border-white/[0.07]
                  dark:bg-[#0d0e10]
                "
              >
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>

            </div>

          </div>

        </section>

        {/* RESULTS */}

        <section className="mt-8">

          <div className="mb-5 flex items-end justify-between">

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
                Subjects
              </p>

              <h2 className="mt-1 text-xl font-bold tracking-tight">
                {status === "Previous Subjects"
                  ? "Previous subjects"
                  : status === "Current Subjects"
                    ? "Current subjects"
                    : "All subjects"}
              </h2>
            </div>

            <span
              className="
                rounded-full
                bg-black/[0.05]
                px-3 py-1.5
                text-[9px]
                font-semibold
                text-black/40
                dark:bg-white/[0.07]
                dark:text-white/40
              "
            >
              {filteredSubjects.length} subjects
            </span>

          </div>

          {/* GROUPS */}

          {Object.keys(groupedSubjects).length === 0 ? (

            <div
              className="
                rounded-[25px]
                border border-dashed
                border-black/[0.12]
                p-12
                text-center
                dark:border-white/[0.12]
              "
            >
              <div className="text-2xl">∅</div>

              <h3 className="mt-3 text-sm font-semibold">
                No subjects found
              </h3>

              <p className="mt-1 text-xs text-black/35 dark:text-white/35">
                Try changing your academic filters.
              </p>
            </div>

          ) : (

            <div className="space-y-8">

              {Object.entries(groupedSubjects).map(
                ([group, groupSubjects]) => (

                  <div key={group}>

                    {/* GROUP HEADER */}

                    <div className="mb-3 flex items-center gap-3">

                      <div className="h-px flex-1 bg-black/[0.07] dark:bg-white/[0.07]" />

                      <span
                        className="
                          rounded-full
                          border border-black/[0.07]
                          bg-white
                          px-3 py-1.5
                          text-[9px]
                          font-semibold
                          text-black/45
                          dark:border-white/[0.07]
                          dark:bg-[#151619]
                          dark:text-white/45
                        "
                      >
                        {group}
                      </span>

                      <div className="h-px flex-1 bg-black/[0.07] dark:bg-white/[0.07]" />

                    </div>

                    {/* SUBJECT ROWS */}

                    <div
                      className="
                        overflow-hidden
                        rounded-[24px]
                        border border-black/[0.07]
                        bg-white
                        dark:border-white/[0.07]
                        dark:bg-[#151619]
                      "
                    >

                      {groupSubjects.map((subject, index) => {

                        const totalTopics = subject.topics ?? 0;
                        const completedTopics = subject.completed ?? 0;
                        const progress =
                          totalTopics > 0
                            ? Math.round((completedTopics / totalTopics) * 100)
                            : 0;

                        return (
                          <Link
                            key={subject._id}
                            href={`/student/subjects/${subject._id}`}
                            className={`
                              group
                              block
                              p-5
                              transition
                              hover:bg-black/[0.025]
                              dark:hover:bg-white/[0.025]
                              ${index !== 0
                                ? "border-t border-black/[0.06] dark:border-white/[0.06]"
                                : ""
                              }
                            `}
                          >

                            <div className="flex flex-col gap-5 lg:flex-row lg:items-center">

                              {/* CODE */}

                              <div className="flex items-center gap-4 lg:w-[300px]">

                                <div
                                  className="
                                    flex h-11 w-11 shrink-0
                                    items-center justify-center
                                    rounded-xl
                                    bg-black/[0.05]
                                    text-[9px]
                                    font-bold
                                    text-black/50
                                    dark:bg-white/[0.07]
                                    dark:text-white/50
                                  "
                                >
                                  {(subject.code || "SUB").slice(-3)}
                                </div>

                                <div className="min-w-0">

                                  <p className="text-[9px] font-semibold text-black/30 dark:text-white/30">
                                    {subject.code}
                                  </p>

                                  <h3 className="mt-1 truncate text-sm font-semibold">
                                    {subject.name}
                                  </h3>

                                </div>

                              </div>

                              {/* FACULTY */}

                              <div className="lg:w-[190px]">

                                <p className="text-[8px] font-semibold uppercase tracking-wider text-black/25 dark:text-white/25">
                                  Faculty
                                </p>

                                <p className="mt-1 text-xs font-medium">
                                  {subject.faculty || "Assigned Faculty"}
                                </p>

                              </div>

                              {/* CREDITS */}

                              <div className="lg:w-[80px]">

                                <p className="text-[8px] font-semibold uppercase tracking-wider text-black/25 dark:text-white/25">
                                  Credits
                                </p>

                                <p className="mt-1 text-xs font-semibold">
                                  {subject.credits ?? "—"}
                                </p>

                              </div>

                              {/* PROGRESS */}

                              <div className="min-w-0 flex-1">

                                <div className="flex items-center justify-between">

                                  <p className="text-[8px] font-semibold uppercase tracking-wider text-black/25 dark:text-white/25">
                                    Topic progress
                                  </p>

                                  <span className="text-[9px] font-semibold">
                                    {progress}%
                                  </span>

                                </div>

                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">

                                  <div
                                    className="h-full rounded-full bg-black dark:bg-white"
                                    style={{
                                      width: `${progress}%`,
                                    }}
                                  />

                                </div>

                                <p className="mt-1.5 text-[9px] text-black/30 dark:text-white/30">
                                  {completedTopics} of{" "}
                                  {totalTopics} topics completed
                                </p>

                              </div>

                              {/* ARROW */}

                              <div
                                className="
                                  flex h-9 w-9 shrink-0
                                  items-center justify-center
                                  rounded-full
                                  border border-black/[0.07]
                                  text-sm
                                  text-black/30
                                  transition
                                  group-hover:bg-black
                                  group-hover:text-white
                                  dark:border-white/[0.07]
                                  dark:text-white/30
                                  dark:group-hover:bg-white
                                  dark:group-hover:text-black
                                "
                              >
                                →
                              </div>

                            </div>

                          </Link>
                        );
                      })}

                    </div>

                  </div>
                )
              )}

            </div>

          )}

        </section>

      </div>

    </main>
  );
}