"use client";

import { useMemo, useState } from "react";

type Mentor = {
  id: number;
  className: string;
  course: string;
  semester: string;
  mentor: string;
  email: string;
};

type Allocation = {
  id: number;
  staff: string;
  subject: string;
  className: string;
  course: string;
  semester: string;
};

const mentorsData: Mentor[] = [
  {
    id: 1,
    className: "MSc IT - I A",
    course: "MSc IT",
    semester: "Semester 1",
    mentor: "Dr. Arun Kumar",
    email: "arun@acadia.edu",
  },
  {
    id: 2,
    className: "MSc IT - I B",
    course: "MSc IT",
    semester: "Semester 1",
    mentor: "Ms. Priya",
    email: "priya@acadia.edu",
  },
  {
    id: 3,
    className: "MSc IT - II A",
    course: "MSc IT",
    semester: "Semester 3",
    mentor: "Mr. Karthik",
    email: "karthik@acadia.edu",
  },
  {
    id: 4,
    className: "BCA - III A",
    course: "BCA",
    semester: "Semester 5",
    mentor: "Dr. Meena",
    email: "meena@acadia.edu",
  },
];

const allocationsData: Allocation[] = [
  {
    id: 1,
    staff: "Dr. Arun Kumar",
    subject: "Programming in C",
    className: "MSc IT - I A",
    course: "MSc IT",
    semester: "Semester 1",
  },
  {
    id: 2,
    staff: "Dr. Arun Kumar",
    subject: "Database Management System",
    className: "MSc IT - I A",
    course: "MSc IT",
    semester: "Semester 1",
  },
  {
    id: 3,
    staff: "Ms. Priya",
    subject: "Web Development",
    className: "MSc IT - I B",
    course: "MSc IT",
    semester: "Semester 1",
  },
  {
    id: 4,
    staff: "Mr. Karthik",
    subject: "Computer Networks",
    className: "MSc IT - II A",
    course: "MSc IT",
    semester: "Semester 3",
  },
  {
    id: 5,
    staff: "Dr. Meena",
    subject: "Operating Systems",
    className: "BCA - III A",
    course: "BCA",
    semester: "Semester 5",
  },
];

export default function MentorsPage() {
  const [activeTab, setActiveTab] = useState<
    "mentors" | "subjects"
  >("mentors");

  const [search, setSearch] = useState("");

  const [mentors, setMentors] = useState(mentorsData);

  const [showMentorModal, setShowMentorModal] =
    useState(false);

  const [selectedClass, setSelectedClass] =
    useState<Mentor | null>(null);

  const [newMentor, setNewMentor] = useState("");

  const filteredMentors = useMemo(() => {
    const value = search.toLowerCase();

    return mentors.filter(
      (item) =>
        item.className.toLowerCase().includes(value) ||
        item.course.toLowerCase().includes(value) ||
        item.semester.toLowerCase().includes(value) ||
        item.mentor.toLowerCase().includes(value)
    );
  }, [search, mentors]);

  const filteredAllocations = useMemo(() => {
    const value = search.toLowerCase();

    return allocationsData.filter(
      (item) =>
        item.staff.toLowerCase().includes(value) ||
        item.subject.toLowerCase().includes(value) ||
        item.className.toLowerCase().includes(value) ||
        item.course.toLowerCase().includes(value)
    );
  }, [search]);

  const openMentorModal = (item: Mentor) => {
    setSelectedClass(item);
    setNewMentor(item.mentor);
    setShowMentorModal(true);
  };

  const saveMentor = () => {
    if (!selectedClass || !newMentor) return;

    setMentors((current) =>
      current.map((item) =>
        item.id === selectedClass.id
          ? {
              ...item,
              mentor: newMentor,
            }
          : item
      )
    );

    setShowMentorModal(false);
    setSelectedClass(null);
  };

  return (
    <main className="min-h-screen min-w-0 bg-[#f4f5f7] text-[#111216] dark:bg-[#0d0e10] dark:text-white">

      {/* HEADER */}
      <header
        className="
          sticky top-0 z-30
          flex h-20 items-center justify-between
          border-b border-black/[0.06]
          bg-[#f4f5f7]/90
          px-5 backdrop-blur-xl
          dark:border-white/[0.06]
          dark:bg-[#0d0e10]/90
          md:px-10
        "
      >
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
            Academic administration
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Mentors & subject allocation
          </h1>
        </div>

        <div className="flex items-center gap-2">

          <div className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs font-medium shadow-sm dark:border-white/[0.07] dark:bg-white/[0.05] sm:block">
            Search ⌘K
          </div>

          <button
            className="
              flex h-9 w-9 items-center justify-center
              rounded-xl
              border border-black/[0.07]
              bg-white
              dark:border-white/[0.07]
              dark:bg-white/[0.05]
            "
          >
            ♧
          </button>

          <div
            className="
              flex h-9 w-9
              items-center justify-center
              rounded-xl
              bg-black
              text-xs font-semibold text-white
              dark:bg-white
              dark:text-black
            "
          >
            H
          </div>

        </div>
      </header>

      {/* CONTENT */}
      <div className="min-w-0 px-5 py-8 md:px-10">

        {/* PAGE INTRO */}
        <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>
            <div
              className="
                mb-3 inline-flex items-center gap-2
                rounded-full
                border border-black/[0.06]
                bg-white
                px-3 py-1.5
                text-[10px] font-medium
                shadow-sm
                dark:border-white/[0.06]
                dark:bg-white/[0.05]
              "
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              Academic year 2026–27
            </div>

            <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
              Mentors
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40 dark:text-white/40">
              View class mentors and manage subject teaching
              allocations across the department.
            </p>
          </div>

        </section>

        {/* TABS */}
        <div
          className="
            mt-8 flex w-full
            rounded-2xl
            border border-black/[0.06]
            bg-white
            p-1
            dark:border-white/[0.06]
            dark:bg-white/[0.04]
            sm:w-fit
          "
        >

          <button
            onClick={() => setActiveTab("mentors")}
            className={`
              flex-1 rounded-xl px-5 py-2.5
              text-xs font-semibold
              transition
              sm:flex-none
              ${
                activeTab === "mentors"
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "text-black/40 hover:text-black dark:text-white/40 dark:hover:text-white"
              }
            `}
          >
            Class Mentors
          </button>

          <button
            onClick={() => setActiveTab("subjects")}
            className={`
              flex-1 rounded-xl px-5 py-2.5
              text-xs font-semibold
              transition
              sm:flex-none
              ${
                activeTab === "subjects"
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "text-black/40 hover:text-black dark:text-white/40 dark:hover:text-white"
              }
            `}
          >
            Subject Allocation
          </button>

        </div>

        {/* SEARCH */}
        <div className="mt-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === "mentors"
                ? "Search class, mentor or course..."
                : "Search staff, subject or class..."
            }
            className="
              w-full max-w-md
              rounded-xl
              border border-black/[0.07]
              bg-white
              px-4 py-3
              text-xs
              outline-none
              transition
              focus:border-black/20

              dark:border-white/[0.08]
              dark:bg-white/[0.04]
              dark:text-white
              dark:placeholder:text-white/30
            "
          />
        </div>

        {/* CLASS MENTORS */}
        {activeTab === "mentors" && (
          <section
            className="
              mt-6 w-full min-w-0
              rounded-[28px]
              border border-black/[0.06]
              bg-white
              p-6
              dark:border-white/[0.06]
              dark:bg-[#17181b]
              md:p-7
            "
          >

            <div className="flex items-center justify-between gap-4">

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                  Classes
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Class mentors
                </h2>
              </div>

              <span className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold text-black/40 dark:bg-white/[0.06] dark:text-white/40">
                {filteredMentors.length} classes
              </span>

            </div>

            <div className="mt-7 space-y-3">

              {filteredMentors.map((item) => (

                <div
                  key={item.id}
                  className="
                    rounded-2xl
                    border border-black/[0.05]
                    p-5
                    transition
                    hover:border-black/[0.12]
                    hover:shadow-sm
                    dark:border-white/[0.06]
                    dark:hover:border-white/[0.12]
                  "
                >

                  <div className="flex min-w-0 flex-col gap-5 xl:flex-row xl:items-center">

                    {/* CLASS */}
                    <div className="min-w-0 flex-1">

                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Class
                      </p>

                      <h3 className="mt-1 text-sm font-semibold">
                        {item.className}
                      </h3>

                      <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                        {item.course} · {item.semester}
                      </p>

                    </div>

                    {/* MENTOR */}
                    <div className="min-w-0 flex-1">

                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Mentor
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {item.mentor}
                      </p>

                      <p className="mt-1 truncate text-[10px] text-black/30 dark:text-white/30">
                        {item.email}
                      </p>

                    </div>

                    {/* STATUS */}
                    <div className="shrink-0">

                      <span
                        className="
                          rounded-full
                          bg-emerald-50
                          px-2.5 py-1
                          text-[9px] font-semibold
                          text-emerald-600
                          dark:bg-emerald-500/10
                          dark:text-emerald-400
                        "
                      >
                        Assigned
                      </span>

                    </div>

                    {/* ACTION */}
                    <div className="shrink-0">

                      <button
                        onClick={() => openMentorModal(item)}
                        className="
                          rounded-xl
                          bg-black/[0.04]
                          px-3 py-2
                          text-[10px] font-semibold
                          hover:bg-black
                          hover:text-white
                          dark:bg-white/[0.06]
                          dark:hover:bg-white
                          dark:hover:text-black
                        "
                      >
                        Change mentor
                      </button>

                    </div>

                  </div>

                </div>

              ))}

              {filteredMentors.length === 0 && (
                <div className="py-12 text-center text-xs text-black/30 dark:text-white/30">
                  No classes found.
                </div>
              )}

            </div>

          </section>
        )}

        {/* SUBJECT ALLOCATION */}
        {activeTab === "subjects" && (
          <section
            className="
              mt-6 w-full min-w-0
              rounded-[28px]
              border border-black/[0.06]
              bg-white
              p-6
              dark:border-white/[0.06]
              dark:bg-[#17181b]
              md:p-7
            "
          >

            <div className="flex items-center justify-between gap-4">

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                  Teaching
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Subject allocation
                </h2>
              </div>

              <span className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold text-black/40 dark:bg-white/[0.06] dark:text-white/40">
                {filteredAllocations.length} allocations
              </span>

            </div>

            <div className="mt-7 space-y-3">

              {filteredAllocations.map((item) => (

                <div
                  key={item.id}
                  className="
                    rounded-2xl
                    border border-black/[0.05]
                    p-5
                    transition
                    hover:border-black/[0.12]
                    hover:shadow-sm
                    dark:border-white/[0.06]
                    dark:hover:border-white/[0.12]
                  "
                >

                  <div className="flex min-w-0 flex-col gap-5 xl:flex-row xl:items-center">

                    {/* STAFF */}
                    <div className="min-w-0 flex-1">

                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Staff
                      </p>

                      <h3 className="mt-1 text-sm font-semibold">
                        {item.staff}
                      </h3>

                    </div>

                    {/* SUBJECT */}
                    <div className="min-w-0 flex-1">

                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Subject
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {item.subject}
                      </p>

                    </div>

                    {/* CLASS */}
                    <div className="min-w-0 flex-1">

                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Class
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {item.className}
                      </p>

                      <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                        {item.course} · {item.semester}
                      </p>

                    </div>

                    {/* STATUS */}
                    <div className="shrink-0">

                      <span
                        className="
                          rounded-full
                          bg-emerald-50
                          px-2.5 py-1
                          text-[9px] font-semibold
                          text-emerald-600
                          dark:bg-emerald-500/10
                          dark:text-emerald-400
                        "
                      >
                        Assigned
                      </span>

                    </div>

                  </div>

                </div>

              ))}

              {filteredAllocations.length === 0 && (
                <div className="py-12 text-center text-xs text-black/30 dark:text-white/30">
                  No subject allocations found.
                </div>
              )}

            </div>

          </section>
        )}

      </div>

      {/* CHANGE MENTOR MODAL */}
      {showMentorModal && selectedClass && (
        <div
          className="
            fixed inset-0 z-50
            flex items-center justify-center
            bg-black/40
            p-4
            backdrop-blur-md
          "
          onClick={() => setShowMentorModal(false)}
        >

          <div
            className="
              w-full max-w-md
              rounded-[28px]
              border border-black/[0.06]
              bg-white
              p-6
              shadow-2xl
              dark:border-white/[0.08]
              dark:bg-[#17181b]
            "
            onClick={(e) => e.stopPropagation()}
          >

            <div className="flex items-start justify-between">

              <div>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-black/30 dark:text-white/30">
                  Mentor assignment
                </p>

                <h2 className="mt-2 text-lg font-semibold">
                  {selectedClass.className}
                </h2>

                <p className="mt-1 text-[10px] text-black/35 dark:text-white/35">
                  Change the mentor assigned to this class.
                </p>
              </div>

              <button
                onClick={() => setShowMentorModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-black/40 hover:bg-black/5 dark:text-white/40 dark:hover:bg-white/5"
              >
                ×
              </button>

            </div>

            <div className="mt-6">

              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-black/30 dark:text-white/30">
                Select mentor
              </label>

              <select
                value={newMentor}
                onChange={(e) => setNewMentor(e.target.value)}
                className="
                  w-full rounded-xl
                  border border-black/[0.08]
                  bg-black/[0.02]
                  px-4 py-3
                  text-xs
                  outline-none

                  dark:border-white/[0.08]
                  dark:bg-white/[0.04]
                  dark:text-white
                "
              >
                <option>Dr. Arun Kumar</option>
                <option>Ms. Priya</option>
                <option>Mr. Karthik</option>
                <option>Dr. Meena</option>
              </select>

            </div>

            <div className="mt-6 flex justify-end gap-2">

              <button
                onClick={() => setShowMentorModal(false)}
                className="
                  rounded-xl
                  px-4 py-2.5
                  text-[10px] font-semibold
                  text-black/50
                  hover:bg-black/5
                  dark:text-white/50
                  dark:hover:bg-white/5
                "
              >
                Cancel
              </button>

              <button
                onClick={saveMentor}
                className="
                  rounded-xl
                  bg-black
                  px-4 py-2.5
                  text-[10px] font-semibold
                  text-white
                  dark:bg-white
                  dark:text-black
                "
              >
                Save mentor
              </button>

            </div>

          </div>

        </div>
      )}

    </main>
  );
}