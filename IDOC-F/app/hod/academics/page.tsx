"use client";

import { useState } from "react";

const initialSubjects = [
  {
    id: 1,
    code: "CS201",
    name: "Data Structures",
    course: "MSc IT",
    semester: "Semester 1",
    topics: 24,
    staff: "Prof. Kumar",
  },
  {
    id: 2,
    code: "CS202",
    name: "Database Systems",
    course: "MSc IT",
    semester: "Semester 1",
    topics: 19,
    staff: "Dr. Priya",
  },
  {
    id: 3,
    code: "CS203",
    name: "Computer Networks",
    course: "MSc IT",
    semester: "Semester 1",
    topics: 21,
    staff: "Not assigned",
  },
  {
    id: 4,
    code: "CS204",
    name: "Web Technologies",
    course: "MSc IT",
    semester: "Semester 2",
    topics: 27,
    staff: "Dr. Meena",
  },
];

const initialCourses = [
  {
    name: "MSc IT",
    code: "MSCIT",
    semesters: 4,
    subjects: 12,
    students: 192,
  },
];

export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState("Subjects");
  const [course, setCourse] = useState("MSc IT");
  const [semester, setSemester] = useState("All");
  const [search, setSearch] = useState("");

  const [subjects, setSubjects] = useState(initialSubjects);

  const [showModal, setShowModal] = useState(false);

  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    semester: "Semester 1",
  });

  const filteredSubjects = subjects.filter((subject) => {
    const matchesSearch =
      subject.name.toLowerCase().includes(search.toLowerCase()) ||
      subject.code.toLowerCase().includes(search.toLowerCase());

    const matchesSemester =
      semester === "All" || subject.semester === semester;

    return matchesSearch && matchesSemester;
  });

  const addSubject = () => {
    if (!newSubject.name || !newSubject.code) return;

    setSubjects((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: newSubject.name,
        code: newSubject.code,
        course: "MSc IT",
        semester: newSubject.semester,
        topics: 0,
        staff: "Not assigned",
      },
    ]);

    setNewSubject({
      name: "",
      code: "",
      semester: "Semester 1",
    });

    setShowModal(false);
  };

  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

        <div>
          <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
            Academic configuration
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Academics
          </h1>
        </div>

        <div className="flex items-center gap-2">

          <button className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs shadow-sm sm:block">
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

      <div className="mx-auto w-full max-w-[1400px] p-5 md:p-10">

        {/* PAGE HEADER */}

        <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              Academic structure

            </div>

            <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
              Academics
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40">
              Manage courses, semesters, subjects and the academic
              structure used across the college.
            </p>

          </div>

        </section>

        {/* COURSE SELECTOR */}

        <section className="mt-8 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">

            <div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Current course
              </p>

              <h2 className="mt-2 text-xl font-semibold">
                Academic structure
              </h2>

            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              <div>

                <label className="text-[9px] uppercase tracking-wider text-black/30">
                  Course
                </label>

                <select
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="mt-1 h-11 min-w-[190px] rounded-xl border border-black/[0.07] bg-white px-4 text-xs outline-none"
                >
                  <option>MSc IT</option>
                  <option>BCA</option>
                  <option>MCA</option>
                </select>

              </div>

              <div>

                <label className="text-[9px] uppercase tracking-wider text-black/30">
                  Semester
                </label>

                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="mt-1 h-11 min-w-[170px] rounded-xl border border-black/[0.07] bg-white px-4 text-xs outline-none"
                >
                  <option>All</option>
                  <option>Semester 1</option>
                  <option>Semester 2</option>
                  <option>Semester 3</option>
                  <option>Semester 4</option>
                </select>

              </div>

            </div>

          </div>

        </section>

        {/* OVERVIEW CARDS */}

        <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            ["01", "Courses", "1"],
            ["02", "Semesters", "4"],
            ["03", "Subjects", "12"],
            ["04", "Topics", "91"],
          ].map(([number, label, value]) => (

            <div
              key={label}
              className="rounded-2xl border border-black/[0.06] bg-white p-5"
            >

              <div className="flex items-center justify-between">

                <span className="text-[9px] font-semibold text-black/20">
                  {number}
                </span>

                <span className="text-xl font-bold tracking-[-0.04em]">
                  {value}
                </span>

              </div>

              <p className="mt-5 text-xs text-black/40">
                {label}
              </p>

            </div>

          ))}

        </section>

        {/* TABS */}

        <section className="mt-8 flex overflow-x-auto rounded-2xl border border-black/[0.06] bg-white p-1.5">

          {["Courses", "Semesters", "Subjects", "Syllabus"].map(
            (tab) => (

              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`min-w-[110px] rounded-xl px-5 py-3 text-[10px] font-semibold transition ${
                  activeTab === tab
                    ? "bg-black text-white"
                    : "text-black/35 hover:text-black"
                }`}
              >
                {tab}
              </button>

            ),
          )}

        </section>

        {/* COURSES */}

        {activeTab === "Courses" && (

          <section className="mt-5 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
                  Programs
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Courses
                </h2>

              </div>

              <button className="rounded-xl bg-black px-4 py-3 text-[10px] font-semibold text-white">
                + Add course
              </button>

            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">

              {initialCourses.map((item) => (

                <div
                  key={item.code}
                  className="rounded-2xl border border-black/[0.06] p-5"
                >

                  <div className="flex items-start justify-between">

                    <div className="flex gap-4">

                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-[9px] font-bold text-white">
                        {item.code.slice(0, 2)}
                      </div>

                      <div>

                        <h3 className="text-sm font-semibold">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-[10px] text-black/30">
                          {item.code}
                        </p>

                      </div>

                    </div>

                    <button className="text-xs text-black/30">
                      •••
                    </button>

                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-2">

                    <div className="rounded-xl bg-black/[0.03] p-3">
                      <p className="text-sm font-bold">
                        {item.semesters}
                      </p>
                      <p className="mt-1 text-[9px] text-black/30">
                        Semesters
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/[0.03] p-3">
                      <p className="text-sm font-bold">
                        {item.subjects}
                      </p>
                      <p className="mt-1 text-[9px] text-black/30">
                        Subjects
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/[0.03] p-3">
                      <p className="text-sm font-bold">
                        {item.students}
                      </p>
                      <p className="mt-1 text-[9px] text-black/30">
                        Students
                      </p>
                    </div>

                  </div>

                </div>

              ))}

            </div>

          </section>

        )}

        {/* SEMESTERS */}

        {activeTab === "Semesters" && (

          <section className="mt-5 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
                  MSc IT
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Semesters
                </h2>

              </div>

              <button className="rounded-xl bg-black px-4 py-3 text-[10px] font-semibold text-white">
                + Add semester
              </button>

            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2">

              {[1, 2, 3, 4].map((item) => (

                <div
                  key={item}
                  className="flex items-center justify-between rounded-2xl border border-black/[0.05] p-5"
                >

                  <div className="flex items-center gap-4">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white">
                      {item}
                    </div>

                    <div>

                      <p className="text-sm font-semibold">
                        Semester {item}
                      </p>

                      <p className="mt-1 text-[10px] text-black/30">
                        MSc IT · Academic structure
                      </p>

                    </div>

                  </div>

                  <button className="rounded-xl bg-black/[0.04] px-3 py-2 text-[10px] font-semibold">
                    Manage
                  </button>

                </div>

              ))}

            </div>

          </section>

        )}

        {/* SUBJECTS */}

        {activeTab === "Subjects" && (

          <section className="mt-5 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

              <div>

                <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
                  {course}
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Subjects
                </h2>

              </div>

              <div className="flex gap-2">

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subjects..."
                  className="h-10 rounded-xl bg-[#f6f6f7] px-4 text-xs outline-none"
                />

                <button
                  onClick={() => setShowModal(true)}
                  className="rounded-xl bg-black px-4 py-3 text-[10px] font-semibold text-white"
                >
                  + Add subject
                </button>

              </div>

            </div>

            <div className="mt-7 overflow-x-auto">

              <table className="w-full min-w-[750px]">

                <thead>

                  <tr className="border-b border-black/[0.06] text-left">

                    <th className="pb-3 text-[9px] uppercase tracking-wider text-black/25">
                      Subject
                    </th>

                    <th className="pb-3 text-[9px] uppercase tracking-wider text-black/25">
                      Semester
                    </th>

                    <th className="pb-3 text-[9px] uppercase tracking-wider text-black/25">
                      Topics
                    </th>

                    <th className="pb-3 text-[9px] uppercase tracking-wider text-black/25">
                      Staff
                    </th>

                    <th className="pb-3 text-right text-[9px] uppercase tracking-wider text-black/25">
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredSubjects.map((subject) => (

                    <tr
                      key={subject.id}
                      className="border-b border-black/[0.05] last:border-0"
                    >

                      <td className="py-5">

                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[9px] font-bold text-violet-600">
                            {subject.code}
                          </div>

                          <div>

                            <p className="text-xs font-semibold">
                              {subject.name}
                            </p>

                            <p className="mt-1 text-[9px] text-black/25">
                              {subject.code}
                            </p>

                          </div>

                        </div>

                      </td>

                      <td className="py-5 text-xs">
                        {subject.semester}
                      </td>

                      <td className="py-5">

                        <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold">
                          {subject.topics}
                        </span>

                      </td>

                      <td className="py-5">

                        <span
                          className={
                            subject.staff === "Not assigned"
                              ? "text-xs font-semibold text-orange-600"
                              : "text-xs font-medium"
                          }
                        >
                          {subject.staff}
                        </span>

                      </td>

                      <td className="py-5 text-right">

                        <button className="rounded-xl bg-black/[0.04] px-3 py-2 text-[10px] font-semibold hover:bg-black hover:text-white">
                          Manage
                        </button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </section>

        )}

        {/* SYLLABUS */}

        {activeTab === "Syllabus" && (

          <section className="mt-5 rounded-[28px] bg-[#111216] p-7 text-white">

            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

              <div>

                <p className="text-[10px] uppercase tracking-[0.15em] text-white/30">
                  Academic content
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Syllabus management
                </h2>

                <p className="mt-2 max-w-xl text-xs leading-5 text-white/35">
                  Upload and structure syllabus content. AI-assisted
                  extraction will be available here.
                </p>

              </div>

              <button className="rounded-xl bg-white px-5 py-3 text-[10px] font-semibold text-black">
                Upload syllabus →
              </button>

            </div>

            <div className="mt-7 grid gap-3 md:grid-cols-3">

              {[
                ["12", "Subjects"],
                ["91", "Topics"],
                ["0", "AI reviewed"],
              ].map(([value, label]) => (

                <div
                  key={label}
                  className="rounded-2xl bg-white/[0.06] p-5"
                >

                  <p className="text-2xl font-bold">
                    {value}
                  </p>

                  <p className="mt-2 text-[10px] text-white/30">
                    {label}
                  </p>

                </div>

              ))}

            </div>

          </section>

        )}

      </div>

      {/* ADD SUBJECT MODAL */}

      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-2xl">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
                  Academic structure
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  Add subject
                </h2>

                <p className="mt-1 text-xs text-black/35">
                  Add a subject to the selected course.
                </p>

              </div>

              <button
                onClick={() => setShowModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/[0.04]"
              >
                ×
              </button>

            </div>

            <div className="mt-7 space-y-5">

              <div>

                <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                  Subject name
                </label>

                <input
                  value={newSubject.name}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Operating Systems"
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] px-4 text-xs outline-none focus:border-black"
                />

              </div>

              <div>

                <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                  Subject code
                </label>

                <input
                  value={newSubject.code}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      code: e.target.value,
                    })
                  }
                  placeholder="e.g. CS205"
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] px-4 text-xs uppercase outline-none focus:border-black"
                />

              </div>

              <div>

                <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                  Semester
                </label>

                <select
                  value={newSubject.semester}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      semester: e.target.value,
                    })
                  }
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                >
                  <option>Semester 1</option>
                  <option>Semester 2</option>
                  <option>Semester 3</option>
                  <option>Semester 4</option>
                </select>

              </div>

            </div>

            <div className="mt-7 flex gap-2">

              <button
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-xl border border-black/[0.08] py-3 text-xs font-semibold"
              >
                Cancel
              </button>

              <button
                onClick={addSubject}
                className="flex-1 rounded-xl bg-black py-3 text-xs font-semibold text-white"
              >
                Add subject
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}