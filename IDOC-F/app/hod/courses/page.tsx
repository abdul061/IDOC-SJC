"use client";

import { useMemo, useState } from "react";

type Course = {
  id: number;
  name: string;
  code: string;
  duration: string;
  departments: number;
  classes: number;
  students: number;
  status: "Active" | "Inactive";
};

const initialCourses: Course[] = [
  {
    id: 1,
    name: "Bachelor of Computer Applications",
    code: "BCA",
    duration: "3 Years",
    departments: 1,
    classes: 3,
    students: 126,
    status: "Active",
  },
  {
    id: 2,
    name: "Master of Science in Information Technology",
    code: "MSc IT",
    duration: "2 Years",
    departments: 1,
    classes: 2,
    students: 74,
    status: "Active",
  },
  {
    id: 3,
    name: "Bachelor of Business Administration",
    code: "BBA",
    duration: "3 Years",
    departments: 1,
    classes: 2,
    students: 82,
    status: "Active",
  },
];

export default function CoursesPage() {
  const [courses, setCourses] =
    useState<Course[]>(initialCourses);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newCourse, setNewCourse] = useState({
    name: "",
    code: "",
    duration: "3 Years",
  });

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesSearch =
        course.name
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        course.code
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        course.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const addCourse = () => {
    if (
      !newCourse.name.trim() ||
      !newCourse.code.trim()
    ) {
      return;
    }

    const course: Course = {
      id: Date.now(),
      name: newCourse.name.trim(),
      code: newCourse.code.trim().toUpperCase(),
      duration: newCourse.duration,
      departments: 1,
      classes: 0,
      students: 0,
      status: "Active",
    };

    setCourses((current) => [...current, course]);

    setNewCourse({
      name: "",
      code: "",
      duration: "3 Years",
    });

    setIsModalOpen(false);
  };

  const toggleStatus = (id: number) => {
    setCourses((current) =>
      current.map((course) =>
        course.id === id
          ? {
              ...course,
              status:
                course.status === "Active"
                  ? "Inactive"
                  : "Active",
            }
          : course
      )
    );
  };

  return (
    <main
      className="
        min-h-screen min-w-0
        bg-[#f4f5f7]
        text-[#111216]

        dark:bg-[#0d0e10]
        dark:text-white
      "
    >
      {/* HEADER */}

      <header
        className="
          sticky top-0 z-30
          flex h-20 items-center justify-between
          border-b border-black/[0.06]
          bg-[#f4f5f7]/90
          px-5
          backdrop-blur-xl

          dark:border-white/[0.06]
          dark:bg-[#0d0e10]/90

          md:px-10
        "
      >
        <div>
          <p
            className="
              text-[10px]
              font-medium
              uppercase
              tracking-[0.15em]
              text-black/30

              dark:text-white/30
            "
          >
            Academic administration
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Courses
          </h1>
        </div>

        <div className="flex items-center gap-2">

          <button
            className="
              hidden
              rounded-xl
              border border-black/[0.07]
              bg-white
              px-4 py-2
              text-xs
              font-medium
              shadow-sm

              dark:border-white/[0.07]
              dark:bg-white/[0.05]

              sm:block
            "
          >
            Search ⌘K
          </button>

          <button
            className="
              flex h-9 w-9
              items-center justify-center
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
              text-xs font-semibold
              text-white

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

        {/* INTRO */}

        <section
          className="
            flex flex-col
            justify-between
            gap-6
            md:flex-row
            md:items-end
          "
        >
          <div>

            <div
              className="
                mb-3
                inline-flex
                items-center
                gap-2
                rounded-full
                border border-black/[0.06]
                bg-white
                px-3 py-1.5
                text-[10px]
                font-medium
                shadow-sm

                dark:border-white/[0.06]
                dark:bg-white/[0.05]
              "
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              Academic year 2026–27
            </div>

            <h2
              className="
                text-3xl
                font-bold
                tracking-[-0.05em]
                md:text-4xl
              "
            >
              Courses
            </h2>

            <p
              className="
                mt-2
                max-w-2xl
                text-sm
                leading-6
                text-black/40

                dark:text-white/40
              "
            >
              Manage academic programs, classes, students and
              course structure across the department.
            </p>

          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="
              shrink-0
              rounded-xl
              bg-black
              px-5 py-3
              text-xs
              font-semibold
              text-white
              transition
              hover:-translate-y-0.5

              dark:bg-white
              dark:text-black
            "
          >
            + Add new course
          </button>

        </section>

        {/* STAT CARDS */}

        <section
          className="
            mt-8
            grid
            grid-cols-2
            gap-3
            lg:grid-cols-4
          "
        >

          <div
            className="
              rounded-2xl
              border border-black/[0.06]
              bg-white
              p-5

              dark:border-white/[0.06]
              dark:bg-[#17181b]
            "
          >
            <p
              className="
                text-[9px]
                font-semibold
                uppercase
                tracking-wider
                text-black/30

                dark:text-white/30
              "
            >
              Total courses
            </p>

            <p className="mt-3 text-2xl font-bold">
              {courses.length}
            </p>
          </div>

          <div
            className="
              rounded-2xl
              border border-black/[0.06]
              bg-white
              p-5

              dark:border-white/[0.06]
              dark:bg-[#17181b]
            "
          >
            <p
              className="
                text-[9px]
                font-semibold
                uppercase
                tracking-wider
                text-black/30

                dark:text-white/30
              "
            >
              Active
            </p>

            <p className="mt-3 text-2xl font-bold">
              {
                courses.filter(
                  (course) => course.status === "Active"
                ).length
              }
            </p>
          </div>

          <div
            className="
              rounded-2xl
              border border-black/[0.06]
              bg-white
              p-5

              dark:border-white/[0.06]
              dark:bg-[#17181b]
            "
          >
            <p
              className="
                text-[9px]
                font-semibold
                uppercase
                tracking-wider
                text-black/30

                dark:text-white/30
              "
            >
              Classes
            </p>

            <p className="mt-3 text-2xl font-bold">
              {courses.reduce(
                (total, course) =>
                  total + course.classes,
                0
              )}
            </p>
          </div>

          <div
            className="
              rounded-2xl
              border border-black/[0.06]
              bg-white
              p-5

              dark:border-white/[0.06]
              dark:bg-[#17181b]
            "
          >
            <p
              className="
                text-[9px]
                font-semibold
                uppercase
                tracking-wider
                text-black/30

                dark:text-white/30
              "
            >
              Students
            </p>

            <p className="mt-3 text-2xl font-bold">
              {courses.reduce(
                (total, course) =>
                  total + course.students,
                0
              )}
            </p>
          </div>

        </section>

        {/* COURSE LIST */}

        <section
          className="
            mt-6
            rounded-[28px]
            border border-black/[0.06]
            bg-white
            p-6

            dark:border-white/[0.06]
            dark:bg-[#17181b]

            md:p-7
          "
        >

          {/* SECTION HEADER */}

          <div
            className="
              flex flex-col
              gap-4
              md:flex-row
              md:items-center
              md:justify-between
            "
          >

            <div>
              <p
                className="
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-[0.15em]
                  text-black/30

                  dark:text-white/30
                "
              >
                Programs
              </p>

              <h2 className="mt-2 text-xl font-semibold">
                Academic courses
              </h2>
            </div>

            {/* FILTERS */}

            <div
              className="
                flex
                flex-col
                gap-2
                sm:flex-row
              "
            >

              <input
                type="text"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search courses..."
                className="
                  rounded-xl
                  border border-black/[0.07]
                  bg-black/[0.02]
                  px-4 py-2.5
                  text-xs
                  outline-none

                  dark:border-white/[0.07]
                  dark:bg-white/[0.04]
                  dark:text-white
                  dark:placeholder:text-white/25
                "
              />

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value)
                }
                className="
                  rounded-xl
                  border border-black/[0.07]
                  bg-white
                  px-4 py-2.5
                  text-xs
                  outline-none

                  dark:border-white/[0.07]
                  dark:bg-[#17181b]
                  dark:text-white
                "
              >
                <option>All</option>
                <option>Active</option>
                <option>Inactive</option>
              </select>

            </div>

          </div>

          {/* COURSES */}

          <div className="mt-7 space-y-3">

            {filteredCourses.map((course) => (

              <div
                key={course.id}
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

                <div
                  className="
                    flex
                    flex-col
                    gap-5
                    xl:flex-row
                    xl:items-center
                  "
                >

                  {/* COURSE NAME */}

                  <div
                    className="
                      flex
                      min-w-0
                      flex-1
                      items-center
                      gap-4
                    "
                  >

                    <div
                      className="
                        flex h-12 w-12
                        shrink-0
                        items-center justify-center
                        rounded-2xl
                        bg-black
                        text-xs
                        font-bold
                        text-white

                        dark:bg-white
                        dark:text-black
                      "
                    >
                      {course.code.slice(0, 2)}
                    </div>

                    <div className="min-w-0">

                      <h3 className="text-sm font-semibold">
                        {course.name}
                      </h3>

                      <p
                        className="
                          mt-1
                          text-[10px]
                          text-black/30

                          dark:text-white/30
                        "
                      >
                        Course code · {course.code}
                      </p>

                    </div>

                  </div>

                  {/* DURATION */}

                  <div className="min-w-[100px]">

                    <p
                      className="
                        text-[9px]
                        uppercase
                        tracking-wider
                        text-black/25

                        dark:text-white/25
                      "
                    >
                      Duration
                    </p>

                    <p className="mt-1 text-xs font-semibold">
                      {course.duration}
                    </p>

                  </div>

                  {/* CLASSES */}

                  <div className="min-w-[90px]">

                    <p
                      className="
                        text-[9px]
                        uppercase
                        tracking-wider
                        text-black/25

                        dark:text-white/25
                      "
                    >
                      Classes
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {course.classes}
                    </p>

                  </div>

                  {/* STUDENTS */}

                  <div className="min-w-[90px]">

                    <p
                      className="
                        text-[9px]
                        uppercase
                        tracking-wider
                        text-black/25

                        dark:text-white/25
                      "
                    >
                      Students
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {course.students}
                    </p>

                  </div>

                  {/* STATUS */}

                  <div className="min-w-[80px]">

                    <span
                      className={`
                        inline-block
                        rounded-full
                        px-2.5 py-1
                        text-[9px]
                        font-semibold

                        ${
                          course.status === "Active"
                            ? `
                              bg-emerald-50
                              text-emerald-600
                              dark:bg-emerald-500/10
                              dark:text-emerald-400
                            `
                            : `
                              bg-black/[0.05]
                              text-black/35
                              dark:bg-white/[0.06]
                              dark:text-white/35
                            `
                        }
                      `}
                    >
                      {course.status}
                    </span>

                  </div>

                  {/* ACTION */}

                  <button
                    onClick={() =>
                      toggleStatus(course.id)
                    }
                    className="
                      rounded-xl
                      border border-black/[0.06]
                      px-3 py-2
                      text-[10px]
                      font-semibold
                      transition

                      hover:bg-black
                      hover:text-white

                      dark:border-white/[0.08]
                      dark:hover:bg-white
                      dark:hover:text-black
                    "
                  >
                    {course.status === "Active"
                      ? "Disable"
                      : "Enable"}
                  </button>

                </div>

              </div>

            ))}

            {filteredCourses.length === 0 && (

              <div
                className="
                  rounded-2xl
                  border border-dashed
                  border-black/[0.08]
                  py-14
                  text-center

                  dark:border-white/[0.08]
                "
              >
                <div className="text-2xl opacity-30">
                  ◌
                </div>

                <p className="mt-3 text-xs font-semibold">
                  No courses found
                </p>

                <p
                  className="
                    mt-1 text-[10px]
                    text-black/30
                    dark:text-white/30
                  "
                >
                  Try changing your search or filter.
                </p>
              </div>

            )}

          </div>

        </section>

      </div>

      {/* CREATE COURSE MODAL */}

      {isModalOpen && (

        <div
          className="
            fixed inset-0 z-50
            flex items-center justify-center
            bg-black/40
            p-4
            backdrop-blur-md
          "
          onClick={() => setIsModalOpen(false)}
        >

          <div
            className="
              w-full
              max-w-md
              rounded-[28px]
              border border-black/[0.06]
              bg-white
              p-6
              shadow-2xl

              dark:border-white/[0.08]
              dark:bg-[#17181b]
            "
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* MODAL HEADER */}

            <div className="flex items-start justify-between">

              <div>

                <p
                  className="
                    text-[9px]
                    font-semibold
                    uppercase
                    tracking-wider
                    text-black/30

                    dark:text-white/30
                  "
                >
                  New academic program
                </p>

                <h2 className="mt-2 text-lg font-semibold">
                  Add new course
                </h2>

                <p
                  className="
                    mt-1
                    text-[10px]
                    text-black/35

                    dark:text-white/35
                  "
                >
                  Create a course for the department.
                </p>

              </div>

              <button
                onClick={() =>
                  setIsModalOpen(false)
                }
                className="
                  flex h-8 w-8
                  items-center justify-center
                  rounded-xl
                  text-black/40
                  hover:bg-black/5

                  dark:text-white/40
                  dark:hover:bg-white/5
                "
              >
                ×
              </button>

            </div>

            {/* FORM */}

            <div className="mt-6 space-y-4">

              {/* COURSE NAME */}

              <div>

                <label
                  className="
                    mb-2 block
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-wider
                    text-black/30

                    dark:text-white/30
                  "
                >
                  Course name
                </label>

                <input
                  type="text"
                  value={newCourse.name}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Bachelor of Computer Applications"
                  className="
                    w-full
                    rounded-xl
                    border border-black/[0.08]
                    bg-black/[0.02]
                    px-4 py-3
                    text-xs
                    outline-none

                    dark:border-white/[0.08]
                    dark:bg-white/[0.04]
                    dark:text-white
                    dark:placeholder:text-white/25
                  "
                />

              </div>

              {/* CODE */}

              <div>

                <label
                  className="
                    mb-2 block
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-wider
                    text-black/30

                    dark:text-white/30
                  "
                >
                  Course code
                </label>

                <input
                  type="text"
                  value={newCourse.code}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      code: e.target.value,
                    })
                  }
                  placeholder="e.g. BCA"
                  className="
                    w-full
                    rounded-xl
                    border border-black/[0.08]
                    bg-black/[0.02]
                    px-4 py-3
                    text-xs
                    uppercase
                    outline-none

                    dark:border-white/[0.08]
                    dark:bg-white/[0.04]
                    dark:text-white
                    dark:placeholder:text-white/25
                  "
                />

              </div>

              {/* DURATION */}

              <div>

                <label
                  className="
                    mb-2 block
                    text-[10px]
                    font-semibold
                    uppercase
                    tracking-wider
                    text-black/30

                    dark:text-white/30
                  "
                >
                  Duration
                </label>

                <select
                  value={newCourse.duration}
                  onChange={(e) =>
                    setNewCourse({
                      ...newCourse,
                      duration: e.target.value,
                    })
                  }
                  className="
                    w-full
                    rounded-xl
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
                  <option>2 Years</option>
                  <option>3 Years</option>
                  <option>4 Years</option>
                  <option>5 Years</option>
                </select>

              </div>

            </div>

            {/* ACTIONS */}

            <div className="mt-6 flex justify-end gap-2">

              <button
                onClick={() =>
                  setIsModalOpen(false)
                }
                className="
                  rounded-xl
                  px-4 py-2.5
                  text-[10px]
                  font-semibold
                  text-black/50
                  hover:bg-black/5

                  dark:text-white/50
                  dark:hover:bg-white/5
                "
              >
                Cancel
              </button>

              <button
                onClick={addCourse}
                disabled={
                  !newCourse.name.trim() ||
                  !newCourse.code.trim()
                }
                className="
                  rounded-xl
                  bg-black
                  px-4 py-2.5
                  text-[10px]
                  font-semibold
                  text-white
                  transition
                  disabled:cursor-not-allowed
                  disabled:opacity-30

                  dark:bg-white
                  dark:text-black
                "
              >
                Create course
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}