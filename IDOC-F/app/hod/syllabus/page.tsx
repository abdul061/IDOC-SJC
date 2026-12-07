"use client";

import { useMemo, useState, useEffect } from "react";

import {
  extractSyllabus,
  SyllabusStructure,
  saveSyllabus
} from "@/services/hod/syllabus.service";
import {
  getCourses,
  Course,
} from "@/services/course.service";
import {
  getSubjects,
  Subject,
} from "@/services/hod/subjects.service";
import {
  getClasses,
  Class,
} from "@/services/class.service";

export default function SyllabusPage() {

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [structure, setStructure] = useState<SyllabusStructure | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [courseData, subjectData, classData] =
          await Promise.all([
            getCourses(),
            getSubjects(),
            getClasses(),
          ]);
        console.log("COURSES:", courseData);
        console.log("SUBJECTS:", subjectData);
        console.log("CLASSES:", classData);
        setCourses(courseData);
        setSubjects(subjectData);
        setClasses(classData);

        if (courseData.length > 0) {
          setSelectedCourseId(
            courseData[0]._id
          );
        }
      } catch (error) {
        console.error(
          "Failed to load syllabus data:",
          error
        );

        setError(
          error instanceof Error
            ? error.message
            : "Failed to load syllabus data"
        );
      }
    };

    loadData();
  }, []);

  const normalizeName = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  // Build a map of classId -> courseId from fetched classes
  const classCourseMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach((c) => {
      if (c.course?._id) {
        map.set(c._id, c.course._id);
      }
    });
    return map;
  }, [classes]);

  const filteredSubjects = useMemo((): Subject[] => {
    if (!selectedCourseId) return subjects;

    return subjects.filter((subject: Subject) => {
      if (!subject.class?._id) return false;

      const classCourseId = classCourseMap.get(subject.class._id);
      return classCourseId === selectedCourseId;
    });
  }, [subjects, classes, selectedCourseId, classCourseMap]);

  const semesters = ["1", "2", "3", "4", "5", "6"];

  const semesterSubjects = useMemo((): Subject[] => {
    if (!selectedSemester) return [];

    return filteredSubjects.filter(
      (subject: Subject) =>
        String(subject.semester) === selectedSemester
    );
  }, [filteredSubjects, selectedSemester]);

  const handleFile = (selectedFile: File | undefined) => {
    if (!selectedFile) return;

    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];

    if (
      allowed.includes(selectedFile.type) ||
      selectedFile.name.endsWith(".pdf") ||
      selectedFile.name.endsWith(".docx")
    ) {
      setFile(selectedFile);
      setStructure(null);
      setShowResult(false);
      setError(null);
    }
  };
  const handleSaveSyllabus = async () => {
    if (!structure) {
      setError("No syllabus structure available.");
      return;
    }

    if (!selectedSubjectId) {
      setError("Please select a subject first.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      await saveSyllabus(
        selectedSubjectId,
        structure,
        file?.name
      );

      setSaveSuccess(true);

      setTimeout(() => {
        setSaveSuccess(false);
      }, 4000);

    } catch (error) {
      console.error("Save syllabus error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to save syllabus"
      );
    } finally {
      setSaving(false);
    }
  };
  const analyzeSyllabus = async () => {
    if (!file) return;

    try {
      setAnalyzing(true);
      setError(null);
      setShowResult(false);

      const result = await extractSyllabus(file);


      console.log("EXTRACT RESULT:", result);
      console.log("STRUCTURE:", result.structure);
      console.log("SECTIONS:", result.structure?.sections);

      setStructure(result.structure);

      setShowResult(true);
    } catch (error) {
      console.error(
        "Failed to extract syllabus:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to extract syllabus"
      );
    } finally {
      setAnalyzing(false);
    }
  };
  const unitCount =
    structure?.sections.length ?? 0;

  const topicCount =
    structure?.sections.reduce(
      (total, section) =>
        total + (section.topics?.length ?? 0),
      0
    ) ?? 0;

  const subtopicCount =
    structure?.sections.reduce(
      (total, section) =>
        total +
        (section.topics?.reduce(
          (count, topic) =>
            count + topic.subtopics.length,
          0
        ) ?? 0),
      0
    ) ?? 0;
  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">

      {/* HEADER */}

      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

        <div>
          <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
            Academic intelligence
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Syllabus
          </h1>
        </div>

        <div className="flex items-center gap-3">

          <div className="hidden rounded-xl border border-black/[0.06] bg-white px-4 py-2 text-[10px] text-black/40 sm:block">
            HOD workspace
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">
            H
          </div>

        </div>

      </header>

      <div className="mx-auto w-full max-w-[1200px] p-5 md:p-10">

        {/* PAGE INTRO */}

        <section>

          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

            <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />

            AI-assisted syllabus analysis

          </div>

          <h2 className="mt-4 text-3xl font-bold tracking-[-0.05em] md:text-4xl">
            Structure your syllabus.
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40">
            Upload an existing syllabus and let the system identify
            units, topics and subtopics before you publish them to
            your academic structure.
          </p>

        </section>

        {/* MAIN CARD */}

        <section className="mt-8 rounded-[30px] border border-black/[0.06] bg-white p-6 md:p-8">
          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
              {error}
            </div>
          )}
          {/* SELECTORS */}

          <div className="grid gap-4 md:grid-cols-3">

            <div>

              <label className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Course
              </label>

              <select
                value={selectedCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setSelectedSemester("");
                  setSelectedSubjectId("");
                }}
                className="mt-2 h-12 w-full rounded-xl border border-black/[0.07] bg-white px-4 text-xs outline-none focus:border-black"
              >
                <option value="">
                  Select course
                </option>

                {courses.map((item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>

              <label className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Semester
              </label>

              <select
                value={selectedSemester}
                onChange={(e) => {
                  setSelectedSemester(e.target.value);
                  setSelectedSubjectId("");
                }}
                disabled={!selectedCourseId}
                className="mt-2 h-12 w-full rounded-xl border border-black/[0.07] bg-white px-4 text-xs outline-none focus:border-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">
                  {selectedCourseId
                    ? "Select semester"
                    : "Select course first"}
                </option>

                {semesters.map((semester) => (
                  <option
                    key={semester}
                    value={semester}
                  >
                    Semester {semester}
                  </option>
                ))}
              </select>

            </div>

            <div>

              <label className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Subject
              </label>

              <select
                value={selectedSubjectId}
                onChange={(e) =>
                  setSelectedSubjectId(e.target.value)
                }
                disabled={!selectedSemester}
                className="mt-2 h-12 w-full rounded-xl border border-black/[0.07] bg-white px-4 text-xs outline-none focus:border-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">
                  {selectedSemester
                    ? "Select subject"
                    : "Select semester first"}
                </option>

                {semesterSubjects.map((item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name}
                  </option>
                ))}
              </select>

            </div>

          </div>

          {/* DIVIDER */}

          <div className="my-8 h-px bg-black/[0.05]" />

          {/* UPLOAD */}

          {!file ? (

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`relative flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border-2 border-dashed transition ${dragging
                ? "border-black bg-black/[0.03]"
                : "border-black/[0.08] bg-[#fafafa]"
                }`}
            >

              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="absolute inset-0 cursor-pointer opacity-0"
              />

              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-xl text-white">
                ↑
              </div>

              <h3 className="mt-5 text-sm font-semibold">
                Drop your syllabus here
              </h3>

              <p className="mt-2 text-xs text-black/30">
                or click anywhere to browse files
              </p>

              <div className="mt-5 flex gap-2">

                <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[9px] font-medium text-black/40">
                  PDF
                </span>

                <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[9px] font-medium text-black/40">
                  DOCX
                </span>

                <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[9px] font-medium text-black/40">
                  Max 10 MB
                </span>

              </div>

            </div>

          ) : (

            /* SELECTED FILE */

            <div className="rounded-[24px] border border-black/[0.06] bg-[#fafafa] p-5">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-4">

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black text-xs font-bold text-white">
                    {file.name.endsWith(".pdf") ? "PDF" : "DOC"}
                  </div>

                  <div className="min-w-0">

                    <p className="truncate text-xs font-semibold">
                      {file.name}
                    </p>

                    <p className="mt-1 text-[10px] text-black/30">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>

                  </div>

                </div>

                <button
                  onClick={() => {
                    setFile(null);
                    setStructure(null);
                    setShowResult(false);
                    setError(null);
                  }}
                  className="rounded-xl border border-black/[0.07] px-4 py-2.5 text-[10px] font-semibold"
                >
                  Remove
                </button>

              </div>

            </div>

          )}

          {/* ANALYZE */}

          {file && !showResult && (

            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#111216] p-5 sm:flex-row sm:items-center">

              <div>

                <p className="text-xs font-semibold text-white">
                  Ready for analysis
                </p>

                <p className="mt-1 text-[10px] text-white/35">
                  The syllabus parser will extract and structure the academic content.
                </p>

              </div>

              <button
                onClick={analyzeSyllabus}
                disabled={analyzing}
                className="rounded-xl bg-white px-5 py-3 text-[10px] font-bold text-black disabled:opacity-50"
              >
                {analyzing
                  ? "Analyzing..."
                  : "Analyze with AI →"}
              </button>

            </div>

          )}

        </section>

        {/* ANALYSIS RESULT */}

        {showResult && (

          <section className="mt-6 rounded-[30px] border border-black/[0.06] bg-white p-6 md:p-8">

            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">

              <div>

                <div className="flex items-center gap-2">

                  <span className="h-2 w-2 rounded-full bg-emerald-500" />

                  <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-emerald-600">
                    Analysis complete
                  </span>

                </div>

                <h2 className="mt-3 text-xl font-bold">
                  AI structured syllabus
                </h2>

                <p className="mt-1 text-xs text-black/35">
                  Review the generated structure before saving.
                </p>

              </div>

              <div className="rounded-xl bg-black/[0.04] px-4 py-3">

                <p className="text-[9px] uppercase tracking-wider text-black/25">
                  Confidence
                </p>

                <p className="mt-1 text-sm font-bold">
                  94%
                </p>

              </div>

            </div>

            {/* AI SUMMARY */}

            <div className="mt-7 grid gap-3 sm:grid-cols-3">

              {[
                [unitCount, "Units identified"],
                [topicCount, "Topics identified"],
                [subtopicCount, "Subtopics identified"],
              ].map(([value, label]) => (

                <div
                  key={label}
                  className="rounded-2xl bg-[#f7f7f8] p-5"
                >
                  <p className="text-2xl font-bold tracking-[-0.04em]">
                    {value}
                  </p>

                  <p className="mt-2 text-[10px] text-black/35">
                    {label}
                  </p>
                </div>

              ))}

            </div>

            {/* UNITS */}

            <div className="mt-4 space-y-3">

              {structure?.sections.map((section) => (

                <div
                  key={`${section.identifier}-${section.number}`}
                  className="rounded-2xl border border-black/[0.06] p-5"
                >

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">

                    <span className="w-fit rounded-lg bg-black px-2.5 py-1.5 text-[9px] font-bold text-white">
                      UNIT {section.identifier}
                    </span>

                    <div className="flex-1">

                      <p className="text-xs font-semibold">
                        {section.title}
                      </p>

                      {section.hours && (
                        <p className="mt-1 text-[10px] text-black/30">
                          {section.hours} Hours
                        </p>
                      )}

                      <div className="mt-4 space-y-2">

                        {section.topics?.map((topic) => (

                          <div
                            key={topic.title}
                            className="rounded-xl bg-black/[0.03] p-3"
                          >

                            <p className="text-[10px] font-semibold">
                              {topic.title}
                            </p>

                            {topic.subtopics.length > 0 && (

                              <div className="mt-2 flex flex-wrap gap-2">

                                {topic.subtopics.map((subtopic) => (

                                  <span
                                    key={subtopic}
                                    className="rounded-lg bg-white px-3 py-1.5 text-[9px] text-black/50"
                                  >
                                    {subtopic}
                                  </span>

                                ))}

                              </div>

                            )}

                          </div>

                        ))}

                      </div>

                    </div>

                    <button
                      className="text-[10px] font-semibold text-black/30 hover:text-black"
                    >
                      Edit
                    </button>

                  </div>

                </div>

              ))}

            </div>

            {/* ACTIONS */}

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-black/[0.06] pt-6 sm:flex-row sm:justify-end">

              <button
                onClick={() => setShowResult(false)}
                className="rounded-xl border border-black/[0.07] px-5 py-3 text-[10px] font-semibold"
              >
                Analyze again
              </button>

              <button
                onClick={handleSaveSyllabus}
                disabled={
                  saving ||
                  !structure ||
                  !selectedSubjectId
                }
                className="rounded-xl bg-black px-5 py-3 text-[10px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : "Approve & Save →"}
              </button>

            </div>
            {saveSuccess && (
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm text-white">
                  ✓
                </div>

                <div>
                  <p className="text-xs font-semibold text-emerald-800">
                    Syllabus approved and saved
                  </p>

                  <p className="mt-0.5 text-[10px] text-emerald-700/60">
                    The syllabus is now linked to the selected subject.
                  </p>
                </div>
              </div>
            )}
          </section>

        )}

        {/* INFO */}

        <section className="mt-6 grid gap-4 md:grid-cols-3">

          <div className="rounded-2xl border border-black/[0.06] bg-white p-5">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              ✦
            </div>

            <h3 className="mt-4 text-xs font-semibold">
              AI extraction
            </h3>

            <p className="mt-2 text-[10px] leading-5 text-black/35">
              Ollama identifies academic structure from uploaded
              syllabus content.
            </p>

          </div>

          <div className="rounded-2xl border border-black/[0.06] bg-white p-5">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              ✓
            </div>

            <h3 className="mt-4 text-xs font-semibold">
              Human review
            </h3>

            <p className="mt-2 text-[10px] leading-5 text-black/35">
              HOD reviews and corrects the generated structure before
              publishing it.
            </p>

          </div>

          <div className="rounded-2xl border border-black/[0.06] bg-white p-5">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              ↗
            </div>

            <h3 className="mt-4 text-xs font-semibold">
              Shared structure
            </h3>

            <p className="mt-2 text-[10px] leading-5 text-black/35">
              Approved topics become available to students and
              assigned teaching staff.
            </p>

          </div>

        </section>

      </div>

    </main>
  );
}