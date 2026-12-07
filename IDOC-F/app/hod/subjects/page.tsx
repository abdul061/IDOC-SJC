"use client";
import { useEffect, useMemo, useState } from "react";

import {
  getSubjects,
  createSubject,
  deleteSubject as deleteSubjectApi,
  Subject,
} from "@/services/hod/subjects.service";

import {
  getClasses,
  Class,
} from "@/services/class.service";

import {
  getCourses,
  Course,
} from "@/services/hod/course.service";


export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        const [courseData, classData] = await Promise.all([
          getCourses(),
          getClasses(),
        ]);

        setCourses(courseData);
        setClasses(classData);

        // Select first course automatically
        if (courseData.length > 0) {
          setSelectedCourseId(courseData[0]._id);
        }

        // Filter classes by selected course
        const filteredClasses = classData.filter(
          (c) => c.course?._id === selectedCourseId
        );
        if (filteredClasses.length > 0) {
          setSelectedClassId(filteredClasses[0]._id);
        } else if (classData.length > 0) {
          setSelectedClassId(classData[0]._id);
        }
      } catch (error) {
        console.error("Failed to load data:", error);
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load data"
        );
      }
    };

    loadData();
  }, []);

  // When course changes, filter classes and select first matching class
  useEffect(() => {
    const matchingClasses = classes.filter(
      (c) => c.course?._id === selectedCourseId
    );
    if (matchingClasses.length > 0) {
      setSelectedClassId(matchingClasses[0]._id);
    } else {
      setSelectedClassId("");
    }
  }, [selectedCourseId, classes]);


  useEffect(() => {
    const loadSubjects = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getSubjects();

        setSubjects(data);
      } catch (error) {
        console.error("Failed to load subjects:", error);

        setError(
          error instanceof Error
            ? error.message
            : "Failed to load subjects"
        );
      } finally {
        setLoading(false);
      }
    };

    loadSubjects();
  }, []);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    credits: "4",
    year: "",
    semester: "",
  });

  const selectedClass = useMemo(() => {
    return classes.find(
      (item) => item._id === selectedClassId
    );
  }, [classes, selectedClassId]);

  const filteredSubjects = useMemo(() => {
    if (!selectedClass) {
      return [];
    }

    return subjects.filter(
      (subject) =>
        subject.class?._id === selectedClass._id
    );
  }, [subjects, selectedClass]);

  const openCreateModal = () => {
    const classData = classes.find((c) => c._id === selectedClassId);
    setNewSubject({
      name: "",
      code: "",
      credits: "4",
      year: classData ? String(classData.year) : "",
      semester: classData ? String(classData.semester) : "",
    });

    setIsModalOpen(true);
  };

  const addSubject = async () => {
    if (!selectedClass) {
      setError("Please select a class");
      return;
    }

    if (
      !newSubject.name.trim() ||
      !newSubject.code.trim() ||
      !newSubject.year.trim() ||
      !newSubject.semester.trim()
    ) {
      setError(
        "Subject name, code, year and semester are required"
      );
      return;
    }

    try {
      setError(null);

      const createdSubject = await createSubject({
        name: newSubject.name.trim(),
        code: newSubject.code.trim(),

        course: selectedClass.course,
        class: selectedClass._id,

        year: Number(newSubject.year),
        semester: Number(newSubject.semester),

        credits: Number(newSubject.credits),
      });

      setSubjects((current) => [
        ...current,
        createdSubject,
      ]);

      setIsModalOpen(false);

      setNewSubject({
        name: "",
        code: "",
        credits: "4",
        year: "",
        semester: "",
      });

    } catch (error) {
      console.error(
        "Failed to create subject:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to create subject"
      );
    }
  };
  

  const deleteSubject = async (id: string) => {
    try {
      await deleteSubjectApi(id);

      setSubjects((current) =>
        current.filter(
          (subject) => subject._id !== id
        )
      );
    } catch (error) {
      console.error(
        "Failed to delete subject:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to delete subject"
      );
    }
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
            Subjects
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
              text-xs
              font-semibold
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
              Subjects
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
              Organize subjects class-wise, year-wise and
              semester-wise across the department.
            </p>

          </div>

          <button
            onClick={openCreateModal}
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
            + Add subject
          </button>
        </section>

        {/* FILTERS */}

        <section
          className="
            mt-8
            rounded-[28px]
            border border-black/[0.06]
            bg-white
            p-6

            dark:border-white/[0.06]
            dark:bg-[#17181b]

            md:p-7
          "
        >

          <div className="flex items-center justify-between">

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
                Academic structure
              </p>

              <h2 className="mt-2 text-xl font-semibold">
                Select class
              </h2>
            </div>

            <span
              className="
                rounded-full
                bg-black/[0.04]
                px-3 py-1.5
                text-[10px]
                font-semibold
                text-black/40

                dark:bg-white/[0.06]
                dark:text-white/40
              "
            >
              {filteredSubjects.length} subjects
            </span>

          </div>

          {/* FILTER GRID */}

          <div
            className="
              mt-6
              grid
              grid-cols-1
              gap-4
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >



            {/* COURSE */}

            <div>
              <label
                className="
                            mb-2 block
                            text-[9px]
                            font-semibold
                            uppercase
                            tracking-wider
                            text-black/30
                            dark:text-white/30
                          "
              >
                Course
              </label>

              <select
                value={selectedCourseId}
                onChange={(e) =>
                  setSelectedCourseId(e.target.value)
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
                <option value="">
                  Select course
                </option>

                {courses.map((item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name} ({item.code})
                  </option>
                ))}
              </select>
            </div>
            {/* CLASS */}
            <div>
              <label
                className="
      mb-2 block
      text-[9px]
      font-semibold
      uppercase
      tracking-wider
      text-black/30

      dark:text-white/30
    "
              >
                Class
              </label>

              <select
                value={selectedClassId}
                onChange={(e) =>
                  setSelectedClassId(e.target.value)
                }
                className="
      w-full
      appearance-none
      rounded-xl
      border border-black/[0.08]
      bg-black/[0.02]
      px-4 py-3
      text-xs
      font-medium
      text-black
      outline-none
      transition

      hover:border-black/[0.15]

      focus:border-black/20
      focus:ring-2
      focus:ring-black/[0.05]

      dark:border-white/[0.08]
      dark:bg-white/[0.04]
      dark:text-white

      dark:hover:border-white/[0.15]
      dark:focus:border-white/20
      dark:focus:ring-white/[0.05]
    "
              >
                <option value="">
                  Select class
                </option>

                {classes
                  .filter((c) => c.course?._id === selectedCourseId)
                  .map((item) => (
                    <option
                      key={item._id}
                      value={item._id}
                    >
                      {item.name}
                      {item.section
                        ? ` - ${item.section}`
                        : ""}
                    </option>
                  ))}
              </select>
            </div>
            {/* YEAR */}


            <div>
              <label
                className="
      mb-2 block
      text-[9px]
      font-semibold
      uppercase
      tracking-wider
      text-black/30
      dark:text-white/30
    "
              >
                Year
              </label>

              <div
                className="
      w-full
      rounded-xl
      border border-black/[0.08]
      bg-black/[0.02]
      px-4 py-3
      text-xs
      dark:border-white/[0.08]
      dark:bg-white/[0.04]
      dark:text-white
    "
              >
                {selectedClass
                  ? `${selectedClass.course?.name || "—"} · Year ${selectedClass.year}`
                  : "Select a class"}
              </div>
            </div>

            {/* SEMESTER */}

            <div>
              <label
                className="
      mb-2 block
      text-[9px]
      font-semibold
      uppercase
      tracking-wider
      text-black/30
      dark:text-white/30
    "
              >
                Semester
              </label>

              <div
                className="
      w-full
      rounded-xl
      border border-black/[0.08]
      bg-black/[0.02]
      px-4 py-3
      text-xs
      dark:border-white/[0.08]
      dark:bg-white/[0.04]
      dark:text-white
    "
              >
                {selectedClass
                  ? `Semester ${selectedClass.semester}`
                  : "Select a class"}
              </div>
            </div>
          </div>

        </section>

        {/* SELECTED CLASS */}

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

          <div
            className="
              flex
              flex-col
              gap-4
              sm:flex-row
              sm:items-end
              sm:justify-between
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
                Current selection
              </p>

              <h2 className="mt-2 text-xl font-semibold">
                {selectedClass?.name ?? "Select a class"}
              </h2>

              <p
                className="
                  mt-1
                  text-xs
                  text-black/35

                  dark:text-white/35
                "
              >

                {selectedClass
                  ? `${selectedClass.course?.name || "—"} · Year ${selectedClass.year} · Semester ${selectedClass.semester}`
                  : "No class selected"}
              </p>

            </div>

            <span
              className="
                w-fit
                rounded-full
                bg-emerald-50
                px-3 py-1.5
                text-[10px]
                font-semibold
                text-emerald-600

                dark:bg-emerald-500/10
                dark:text-emerald-400
              "
            >
              {filteredSubjects.length} subjects
            </span>

          </div>

          {/* SUBJECT LIST */}
          {loading && (
            <div className="py-12 text-center">
              <p className="text-xs text-black/40">
                Loading subjects...
              </p>
            </div>
          )}
          <div className="mt-7 space-y-3">

            {!loading &&
              filteredSubjects.map((subject) => (

                <div
                  key={subject._id}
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
                    gap-4
                    md:flex-row
                    md:items-center
                    md:justify-between
                  "
                  >

                    {/* SUBJECT */}

                    <div className="flex min-w-0 items-center gap-4">

                      <div
                        className="
                        flex h-11 w-11
                        shrink-0
                        items-center justify-center
                        rounded-2xl
                        bg-black
                        text-[10px]
                        font-bold
                        text-white

                        dark:bg-white
                        dark:text-black
                      "
                      >
                        {subject.code.slice(-2)}
                      </div>

                      <div className="min-w-0">

                        <h3 className="truncate text-sm font-semibold">
                          {subject.name}
                        </h3>

                        <p
                          className="
                          mt-1
                          text-[10px]
                          text-black/30

                          dark:text-white/30
                        "
                        >
                          {subject.code}
                        </p>

                      </div>

                    </div>

                    {/* DETAILS */}

                    <div
                      className="
                      flex
                      items-center
                      gap-6
                      md:justify-end
                    "
                    >

                      <div>
                        <p
                          className="
                          text-[9px]
                          uppercase
                          tracking-wider
                          text-black/25

                          dark:text-white/25
                        "
                        >
                          Credits
                        </p>

                        <p className="mt-1 text-xs font-semibold">
                          {subject.credits}
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          deleteSubject(subject._id)
                        }
                        className="
                        rounded-xl
                        border border-black/[0.06]
                        px-3 py-2
                        text-[10px]
                        font-semibold
                        text-black/40
                        transition
                        hover:border-red-200
                        hover:bg-red-50
                        hover:text-red-600

                        dark:border-white/[0.08]
                        dark:text-white/40
                        dark:hover:border-red-500/20
                        dark:hover:bg-red-500/10
                        dark:hover:text-red-400
                      "
                      >
                        Remove
                      </button>

                    </div>

                  </div>

                </div>

              ))}

            {filteredSubjects.length === 0 && (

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
                  No subjects added
                </p>

                <p
                  className="
                    mt-1
                    text-[10px]
                    text-black/30

                    dark:text-white/30
                  "
                >
                  Add a subject for this class and semester.
                </p>

                <button
                  onClick={openCreateModal}
                  className="
                    mt-5
                    rounded-xl
                    bg-black
                    px-4 py-2.5
                    text-[10px]
                    font-semibold
                    text-white

                    dark:bg-white
                    dark:text-black
                  "
                >
                  + Add subject
                </button>

              </div>

            )}

          </div>

        </section>

      </div>

      {/* ADD SUBJECT MODAL */}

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
            onClick={(e) => e.stopPropagation()}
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
                  New subject
                </p>

                <h2 className="mt-2 text-lg font-semibold">
                  Add subject
                </h2>

                <p
                  className="
                    mt-1
                    text-[10px]
                    text-black/35

                    dark:text-white/35
                  "
                >
                  {selectedClass
                    ? `${selectedClass.course?.name || "—"} · ${selectedClass.name} · Year ${selectedClass.year} · Semester ${selectedClass.semester}`
                    : "No class selected"}
                </p>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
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

              {/* SUBJECT NAME */}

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
                  Subject name
                </label>

                <input
                  type="text"
                  value={newSubject.name}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Web Technology"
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
                  Subject code
                </label>

                <input
                  type="text"
                  value={newSubject.code}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      code: e.target.value,
                    })
                  }
                  placeholder="e.g. BCA505"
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

              {/* CREDITS */}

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
                  Credits
                </label>

                <select
                  value={newSubject.credits}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      credits: e.target.value,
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
                  <option value="1">1 Credit</option>
                  <option value="2">2 Credits</option>
                  <option value="3">3 Credits</option>
                  <option value="4">4 Credits</option>
                  <option value="5">5 Credits</option>
                  <option value="6">6 Credits</option>
                </select>

              </div>

              {/* YEAR */}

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
                  Year
                </label>

                <select
                  value={newSubject.year}
                  onChange={(e) =>
                    setNewSubject({
                      ...newSubject,
                      year: e.target.value,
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
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>

              </div>

              {/* SEMESTER */}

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
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                </select>

              </div>

            </div>

            {/* MODAL ACTIONS */}

            <div className="mt-6 flex justify-end gap-2">

              <button
                onClick={() => setIsModalOpen(false)}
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
                onClick={addSubject}
                disabled={
                  !newSubject.name.trim() ||
                  !newSubject.code.trim()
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
                Add Subject
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}
