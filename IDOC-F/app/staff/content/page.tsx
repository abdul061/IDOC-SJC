"use client";

import { useMemo, useState, useEffect } from "react";
import { getMyAssignments } from "@/services/staff/subjectAssignment.service";
import {
  analyzeTeachingContent,
  getSyllabusBySubject,
  getTeachingContent,
  type TeachingContentAnalysisResponse,
} from "@/services/ai/teachingContent.service";
import { saveTeachingContent } from '@/services/ai/teachingContent.service'
type AssignedSubject = {
  _id: string;
  name: string;
  code?: string;
  className?: string;
};

type ContentStatus = "Draft" | "Published";
type AnalysisStatus =
  | "covered"
  | "partial"
  | "missing";

interface AnalysisSubtopic {
  title: string;
  status: AnalysisStatus;
  confidence: number;
  evidence: string[];
  reason: string;
}

interface AnalysisTopic {
  title: string;
  subtopics: AnalysisSubtopic[];
}

interface AnalysisUnit {
  number: number;
  identifier: string;
  title: string;
  topics: AnalysisTopic[];
}

interface OutsideSyllabusItem {
  title: string;
  content: string;
  confidence: number;
  reason: string;
}

interface TeachingAnalysis {
  total: number;
  covered: number;
  partial: number;
  missing: number;
  coveragePercentage: number;
  units: AnalysisUnit[];
  outsideSyllabus: OutsideSyllabusItem[];
}
type ContentItem = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  type: string;
  status: ContentStatus;
  updated: string;

  unitNumbers?: number[];
  extractedText?: string;
  analysis?: any;
};
const initialContent: ContentItem[] = [];
export default function ContentPage() {
  const [subjects, setSubjects] = useState<AssignedSubject[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const selectedSubject = subjects.find(
    (subject) =>
      subject._id === selectedSubjectId
  );
  const [analysis, setAnalysis] =useState<TeachingContentAnalysisResponse | null>(null);

  const [showAnalysis, setShowAnalysis] =    useState(false);

  const [analyzing, setAnalyzing] =    useState(false);
  const [content, setContent] = useState<ContentItem[]>(initialContent);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<"All" | ContentStatus>("All");

  const [showCreateModal, setShowCreateModal] = useState(false);

  const [showAIModal, setShowAIModal] = useState(false);

  const [previewItem, setPreviewItem] = useState<ContentItem | null>(null);
  const [selectedUnits, setSelectedUnits] = useState<number[]>([1]);
  const [newTitle, setNewTitle] = useState("");
const toggleUnit = (unitNumber: number) => {
  setSelectedUnits((current: number[]) => {
    if (current.includes(unitNumber)) {
      return current.filter(
        (unit: number) =>
          unit !== unitNumber
      );
    }

    return [...current, unitNumber].sort(
      (a, b) => a - b
    );
  });
};
  const [newTopic, setNewTopic] = useState("");

  const [showUploadModal, setShowUploadModal] = useState(false);

  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);

  const [newType, setNewType] = useState("Lesson");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analyzedFile, setAnalyzedFile] = useState<File | null>(null);
  type SyllabusUnit = {
    identifier: string;
    number: number;
    title: string;
    hours: number | null;
  };

//   const loadTeachingContent = async (
//   subjectId: string
// ) => {
//   try {
//     const response =
//       await getTeachingContent(subjectId);

//     console.log(
//       "Saved teaching content:",
//       response
//     );

//     const items: ContentItem[] =
//       (response.content || []).map(
//         (note: any, index: number) => ({
//           id:
//             index +
//             1,

//           title:
//             note.originalFileName ||
//             "Teaching Notes",

//           subject:
//             note.subject?.name ||
//             selectedSubject?.name ||
//             "",

//           topic:
//             note.unitNumbers?.length
//               ? `Unit ${note.unitNumbers.join(", ")}`
//               : "Teaching Notes",

//           type: "Notes",

//           status: "Draft",

//           updated:
//             note.updatedAt
//               ? new Date(
//                   note.updatedAt
//                 ).toLocaleDateString()
//               : "Recently",
//         })
//       );

//     setContent(items);

//   } catch (error) {
//     console.error(
//       "Failed to load teaching content:",
//       error
//     );

//     setContent([]);
//   }
// };



  const [syllabusUnits, setSyllabusUnits] =
    useState<SyllabusUnit[]>([]);


  const [error, setError] = useState("");
  const handleAnalyze = async () => {
    if (!selectedSubjectId) {
      setError("Please select a subject");
      return;
    }

    if (!selectedFile) {
      setError("Please select a file");
      return;
    }

    try {
      setAnalyzing(true);
      setError("");

     const response = await analyzeTeachingContent(
  selectedSubjectId,
  selectedUnits,
  selectedFile
);

console.log("ANALYSIS RESULT:", response);
console.log(
  "ANALYZED UNIT NUMBERS:",
  response.unitNumbers
);

setAnalysis(response);

// IMPORTANT:
// Preserve the actual File for the later save operation.
setAnalyzedFile(selectedFile);

// Close upload modal
setShowUploadModal(false);

// Open result modal
setShowAnalysis(true);

// Don't delete the file yet
setSelectedFile(null);

    } catch (error) {
      console.error(
        "Analysis failed:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to analyze teaching content"
      );
    } finally {
      setAnalyzing(false);
    }
  };
  async function handleUpload() {
    if (!uploadFile || !selectedSubjectId) {
      return;
    }

    try {
      setUploading(true);

      console.log(
        "Ready to upload:",
        {
          subjectId: selectedSubjectId,
          file: uploadFile.name,
        }
      );

      // Backend upload will be connected next.

      setShowUploadModal(false);
      setUploadFile(null);

    } catch (error) {
      console.error(
        "Teaching notes upload failed:",
        error
      );
    } finally {
      setUploading(false);
    }
  }

const handleSaveAnalysis = async () => {
  if (!analysis) {
    return;
  }

  if (!analyzedFile) {
    alert("The original teaching file is missing. Please analyze the file again.");
    return;
  }

  const unitNumbers = analysis.unitNumbers;

  if (
    !Array.isArray(unitNumbers) ||
    unitNumbers.length === 0
  ) {
    alert("No analyzed units available to save");
    return;
  }

  try {
    setSaving(true);

    const saved = await saveTeachingContent({
      file: analyzedFile,

      subjectId:
        analysis.subject._id,

      syllabusId:
        analysis.syllabus._id,

      unitNumbers,

      extractedText:
        analysis.extractedText,

      analysis:
        analysis.analysis,
    });

console.log("========== SAVED TEACHING NOTE ==========");
console.log("Success:", saved?.success);
console.log("Message:", saved?.message);
console.log("Note ID:", saved?.note?._id);
console.log("Subject:", saved?.note?.subject);
console.log("Syllabus:", saved?.note?.syllabus);
console.log("Units:", saved?.note?.unitNumbers);
console.log("Original file:", saved?.note?.originalFileName);
console.log("MIME type:", saved?.note?.mimeType);
console.log("File path:", saved?.note?.filePath);
console.log("Status:", saved?.note?.status);
console.log("==========================================");

    setShowAnalysis(false);
    setAnalysis(null);
    setAnalyzedFile(null);

    alert(
      "Teaching notes saved successfully"
    );

  } catch (error) {
    console.error(
      "Save teaching content error:",
      error
    );

    alert(
      error instanceof Error
        ? error.message
        : "Failed to save teaching notes"
    );

  } finally {
    setSaving(false);
  }
};

  useEffect(() => {
    async function loadSubjects() {
      try {
        const assignments = await getMyAssignments();

        const assigned = assignments.map(
          (assignment: any) => ({
            _id:
              assignment.subject?._id ||
              assignment.subject?.id,

            name:
              assignment.subject?.name ||
              "",

            code:
              assignment.subject?.code,

            className:
              assignment.className,
          })
        );

        setSubjects(assigned);

        if (assigned.length > 0) {
          setSelectedSubjectId(
            assigned[0]._id
          );
        }
      } catch (error) {
        console.error(
          "Failed to load assigned subjects:",
          error
        );
      }
    }
    const loadSyllabus = async (subjectId: string) => {
      try {
        const response =
          await getSyllabusBySubject(subjectId);

        console.log(
          "Syllabus loaded:",
          response
        );

        setSyllabusUnits(
          response.syllabus?.units || []
        );

       setSelectedUnits([]);

      } catch (error) {
        console.error(
          "Failed to load syllabus:",
          error
        );

        setSyllabusUnits([]);
        setSelectedUnits([]);
      }
    };
    loadSubjects();
  }, []);
  const loadSyllabus = async (subjectId: string) => {
    try {
      const response =
        await getSyllabusBySubject(subjectId);

      console.log(
        "Syllabus loaded:",
        response
      );

      setSyllabusUnits(
        response.syllabus?.units || []
      );

      setSelectedUnits([]);

    } catch (error) {
      console.error(
        "Failed to load syllabus:",
        error
      );

      setSyllabusUnits([]);
     setSelectedUnits([]);
    }
  };
useEffect(() => {
  if (!selectedSubjectId) {
    setSyllabusUnits([]);
    setContent([]);
    return;
  }

  loadSyllabus(selectedSubjectId);
  loadTeachingContent(selectedSubjectId);
}, [selectedSubjectId]);
  const filteredContent = useMemo(() => {
    return content.filter((item) => {
      const matchesSubject =
        !selectedSubject ||
        item.subject === selectedSubject.name;
      const matchesFilter =
        filter === "All" || item.status === filter;

      const query = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.topic.toLowerCase().includes(query);

      return (
        matchesSubject &&
        matchesFilter &&
        matchesSearch
      );
    });
  }, [
    content,
    selectedSubject,
    filter,
    search,
  ]);

  const publishedCount = content.filter(
    (item) =>
      item.subject === selectedSubject?.name &&
      item.status === "Published",
  ).length;

  const draftCount = content.filter(
    (item) =>
      item.subject === selectedSubject?.name &&
      item.status === "Draft",
  ).length;

  function createContent() {
    if (!newTitle.trim() || !newTopic.trim()) {
      return;
    }
    if (
      !selectedSubjectId ||
      !newTitle.trim() ||
      !newTopic.trim()
    ) {
      return;
    }
    const newItem: ContentItem = {
      id: String(Date.now()),
      title: newTitle,
      subject: selectedSubject?.name || "",
      topic: newTopic,
      type: newType,
      status: "Draft",
      updated: "Just now",
    };

    setContent((prev) => [
      newItem,
      ...prev,
    ]);

    setNewTitle("");
    setNewTopic("");
    setNewType("Lesson");

    setShowCreateModal(false);
  }

  function togglePublish(id: string) {
    setContent((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
            ...item,
            status:
              item.status === "Published"
                ? "Draft"
                : "Published",
            updated: "Just now",
          }
          : item,
      ),
    );
  }
const loadTeachingContent = async (subjectId: string) => {
  try {
    const response = await getTeachingContent(subjectId);

    console.log("SAVED NOTES RESPONSE:", response);

    const notes =
      response.content ||
      response.notes ||
      response.teachingNotes ||
      [];

    const items: ContentItem[] = notes.map(
      (note: any) => ({
        id: String(note._id),

        title:
          note.originalFileName ||
          "Teaching Notes",

        subject:
          note.subject?.name ||
          selectedSubject?.name ||
          "",

        topic:
          Array.isArray(note.unitNumbers) &&
          note.unitNumbers.length > 0
            ? note.unitNumbers
                .map((unit: number) => `Unit ${unit}`)
                .join(" • ")
            : "Teaching Notes",

        type: "Notes",

        status:
          note.status === "published"
            ? "Published"
            : "Draft",

        updated:
          note.updatedAt
            ? new Date(
                note.updatedAt
              ).toLocaleDateString()
            : "Recently",

        unitNumbers:
          note.unitNumbers || [],

        extractedText:
          note.extractedText || "",

        analysis:
          note.analysis || null,
      })
    );

    console.log(
      "CONTENT ITEMS:",
      items
    );

    setContent(items);

  } catch (error) {
    console.error(
      "Failed to load teaching content:",
      error
    );

    setContent([]);
  }
};
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#111216] dark:bg-[#0c0d0f] dark:text-white">
      {showUploadModal && (
        <Modal
          title="Upload teaching notes"
          onClose={() => setShowUploadModal(false)}
        >
          <div className="space-y-5">
            <div className="mt-5">

              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-black/40 dark:text-white/40">
                Select unit to analyze
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {syllabusUnits.map((unit) => {
                  const selected =
                    selectedUnits.includes(unit.number);

                  return (
                    <button
                      key={unit.number}
                      type="button"
                      onClick={() =>
                        toggleUnit(unit.number)
                      }
                      className={`
          relative rounded-2xl border px-4 py-4
          text-left transition-all duration-200
          ${selected
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                          : "border-black/[0.08] bg-white text-black/60 hover:border-emerald-300 hover:bg-emerald-50 dark:border-white/[0.08] dark:bg-[#151619] dark:text-white/60 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-500/10"
                        }
        `}
                    >
                      <div className="flex items-center justify-between">

                        <span
                          className={`
              flex h-8 w-8 items-center justify-center
              rounded-lg text-[10px] font-bold
              ${selected
                              ? "bg-white/20 text-white"
                              : "bg-black/[0.05] text-black/50 dark:bg-white/[0.06] dark:text-white/50"
                            }
            `}
                        >
                          {unit.number}
                        </span>

                        {selected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-emerald-500">
                            ✓
                          </span>
                        )}

                      </div>

                      <p
                        className={`
            mt-3 text-xs font-bold
            ${selected
                            ? "text-white"
                            : "text-black dark:text-white"
                          }
          `}
                      >
                        Unit {unit.number}
                      </p>

                      <p
                        className={`
            mt-1 line-clamp-2 text-[9px]
            ${selected
                            ? "text-white/75"
                            : "text-black/40 dark:text-white/40"
                          }
          `}
                      >
                        {unit.title}
                      </p>
                    </button>
                  );
                })}
              </div>

            </div>
            <div>
              <p className="text-xs font-semibold">
                Upload your notes
              </p>

              <p className="mt-1 text-[10px] leading-5 text-black/40 dark:text-white/40">
                RELEARN will organize your notes against
                the approved syllabus and identify missing
                or additional content.
              </p>
            </div>

            <label className="flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-black/[0.12] bg-black/[0.02] text-center dark:border-white/[0.12] dark:bg-white/[0.02]">

              <span className="text-2xl">
                ↑
              </span>

              <span className="mt-3 text-xs font-semibold">
                {selectedFile
                  ? selectedFile.name
                  : "Choose notes"}
              </span>

              <span className="mt-1 text-[9px] text-black/30 dark:text-white/30">
                PDF, DOCX or PPTX
              </span>

              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;

                  setSelectedFile(file);
                  setAnalysis(null);
                  setError("");
                }}
                className="block w-full text-sm text-white/70"
              />
            </label>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={
                analyzing ||
                !selectedSubjectId ||
                !selectedFile ||
                !selectedUnits
              }
              className="rounded-xl bg-white px-5 py-3 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {analyzing
                ? "Analyzing..."
                : "Analyze Content"}
            </button>
            {error && (
              <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-400">
                {error}
              </div>
            )}
          </div>
        </Modal>
      )}
      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#f7f7f5]/90 px-5 py-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

          <div>

            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
              Teaching workspace
            </p>

            <h1 className="mt-1 text-xl font-bold tracking-tight">
              Content
            </h1>

          </div>

          <div className="flex flex-wrap gap-2">

            <button
              onClick={() => setShowAIModal(true)}
              className="rounded-xl bg-black px-4 py-2.5 text-[10px] font-semibold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-black"
            >
              ✦ Generate with AI
            </button>
            <button
              onClick={() => setShowUploadModal(true)}
              className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-[10px] font-semibold dark:border-white/[0.07] dark:bg-white/[0.05]"
            >
              ↑ Upload notes
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-[10px] font-semibold dark:border-white/[0.07] dark:bg-white/[0.05]"
            >
              + Create content
            </button>

          </div>

        </div>

      </header>
      {analysis && (
        <div className="mx-auto max-w-[1400px] px-5 pt-8 md:px-10">

          {/* ANALYSIS HEADER */}
          <section className="rounded-[28px] border border-black/[0.07] bg-white p-6 shadow-sm dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
                  Teaching content analysis
                </p>

                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  {analysis.originalFileName}
                </h2>

                <p className="mt-2 text-xs text-black/40 dark:text-white/40">
                  {analysis.subject.name} ·{" "}
                  {analysis.subject.code}
                </p>
              </div>

              <div className="rounded-full bg-emerald-50 px-3 py-1.5 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                ✓ Content extracted
              </div>

            </div>

          </section>

          {/* SYLLABUS */}
          <section className="mt-5 rounded-[28px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

            {/* HEADER */}

            <div className="flex items-center justify-between">

              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/30 dark:text-white/30">
                  Analysis
                </p>

                <h2 className="mt-1 text-lg font-bold">
                  Syllabus coverage
                </h2>

                <p className="mt-1 text-[10px] text-black/40 dark:text-white/40">
                  Teaching material matched against each syllabus topic
                </p>
              </div>
              <div className="mt-6 flex items-center justify-end gap-3">

                <button
                  type="button"
                  onClick={() => {
                    setAnalysis(null);
                    setShowAnalysis(false);
                  }}
                  disabled={saving}
                  className="rounded-xl border border-black/[0.08] px-4 py-2.5 text-xs font-semibold text-black/60 transition hover:bg-black/[0.04] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:text-white/60 dark:hover:bg-white/[0.04]"
                >
                  Discard
                </button>

                <button
                  type="button"
                  onClick={handleSaveAnalysis}
                  disabled={saving || !analysis}
                  className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  {saving
                    ? "Saving..."
                    : "Save notes"}
                </button>

              </div>
              <span className="rounded-full bg-black/[0.05] px-3 py-1.5 text-[9px] font-semibold dark:bg-white/[0.06]">
                {analysis.analysis.units.length} Units
              </span>

            </div>


            {/* UNITS */}

            <div className="mt-6 space-y-4">

              {analysis.analysis.units.map((unit) => (

                <div
                  key={`${unit.identifier}-${unit.number}`}
                  className="overflow-hidden rounded-2xl border border-black/[0.06] dark:border-white/[0.06]"
                >

                  {/* UNIT HEADER */}

                  <div className="bg-[#f7f7f5] px-5 py-4 dark:bg-white/[0.03]">

                    <div className="flex items-center gap-3">

                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-[9px] font-bold text-white dark:bg-white dark:text-black">
                        {unit.number}
                      </span>

                      <div>

                        <p className="text-xs font-bold">
                          {unit.title}
                        </p>

                      </div>

                    </div>

                  </div>


                  {/* TOPICS */}

                  <div className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">

                    {unit.topics.map((topic) => (

                      <div
                        key={topic.title}
                        className="px-5 py-5"
                      >

                        {/* TOPIC */}

                        <div className="flex items-center justify-between gap-3">

                          <p className="text-xs font-bold">
                            {topic.title}
                          </p>

                          <span className="text-[9px] text-black/30 dark:text-white/30">
                            {topic.subtopics.length} items
                          </span>

                        </div>


                        {/* SUBTOPICS */}

                        <div className="mt-3 space-y-2">

                          {topic.subtopics.map(
                            (subtopic) => {

                              const isCovered =
                                subtopic.status === "covered";

                              const isPartial =
                                subtopic.status === "partial";

                              const isMissing =
                                subtopic.status === "missing";

                              return (

                                <div
                                  key={subtopic.title}
                                  className={`
                          rounded-2xl border p-4
                          ${isCovered
                                      ? "border-emerald-500/20 bg-emerald-500/[0.04]"
                                      : isPartial
                                        ? "border-amber-500/20 bg-amber-500/[0.04]"
                                        : "border-red-500/20 bg-red-500/[0.035]"
                                    }
                        `}
                                >

                                  {/* SUBTOPIC HEADER */}

                                  <div className="flex items-center justify-between gap-3">

                                    <div className="flex min-w-0 items-center gap-3">

                                      <span
                                        className={`
                                flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold
                                ${isCovered
                                            ? "bg-emerald-500/10 text-emerald-500"
                                            : isPartial
                                              ? "bg-amber-500/10 text-amber-500"
                                              : "bg-red-500/10 text-red-500"
                                          }
                              `}
                                      >
                                        {isCovered
                                          ? "✓"
                                          : isPartial
                                            ? "◐"
                                            : "×"}
                                      </span>

                                      <p className="truncate text-xs font-semibold">
                                        {subtopic.title}
                                      </p>

                                    </div>


                                    {/* STATUS */}

                                    <span
                                      className={`
                              shrink-0 rounded-full px-2.5 py-1 text-[8px] font-bold uppercase tracking-wider
                              ${isCovered
                                          ? "bg-emerald-500/10 text-emerald-500"
                                          : isPartial
                                            ? "bg-amber-500/10 text-amber-500"
                                            : "bg-red-500/10 text-red-500"
                                        }
                            `}
                                    >
                                      {isCovered
                                        ? "Covered"
                                        : isPartial
                                          ? "Partial"
                                          : "Not covered"}
                                    </span>

                                  </div>


                                  {/* TEACHING MATERIAL */}

                                  {subtopic.content &&
                                    subtopic.content.trim() !== "" && (

                                      <div className="mt-4 rounded-xl bg-white/70 p-4 dark:bg-black/20">

                                        <div className="mb-2 flex items-center justify-between">

                                          <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-black/30 dark:text-white/30">
                                            Teaching material found
                                          </p>

                                          <span className="text-[8px] text-black/30 dark:text-white/30">
                                            {Math.round(
                                              subtopic.confidence * 100
                                            )}
                                            % confidence
                                          </span>

                                        </div>

                                        <p className="text-[11px] leading-6 text-black/60 dark:text-white/60">
                                          {subtopic.content}
                                        </p>

                                      </div>

                                    )}


                                  {/* MISSING */}

                                  {isMissing && (

                                    <div className="mt-4 rounded-xl border border-red-500/10 bg-red-500/[0.04] p-3">

                                      <p className="text-[10px] leading-5 text-red-500/70 dark:text-red-300/60">
                                        No teaching material for this
                                        syllabus topic was found in
                                        the uploaded document.
                                      </p>

                                    </div>

                                  )}


                                  {/* PARTIAL */}

                                  {isPartial && (

                                    <div className="mt-4 rounded-xl border border-amber-500/10 bg-amber-500/[0.04] p-3">

                                      <p className="text-[10px] leading-5 text-amber-600/70 dark:text-amber-300/60">
                                        Teaching material was found,
                                        but it does not completely
                                        cover this syllabus topic.
                                      </p>

                                    </div>

                                  )}


                                  {/* REASON */}

                                  {subtopic.reason && (

                                    <p className="mt-3 text-[9px] leading-5 text-black/30 dark:text-white/30">
                                      {subtopic.reason}
                                    </p>

                                  )}

                                </div>

                              );
                            }
                          )}

                        </div>

                      </div>

                    ))}

                  </div>

                </div>

              ))}

            </div>


            {/* OUTSIDE SYLLABUS */}

            {analysis.analysis.outsideSyllabus?.length > 0 && (

              <div className="mt-6 rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-5">

                <div className="flex items-center justify-between">

                  <div>

                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-amber-500">
                      Additional content
                    </p>

                    <h3 className="mt-1 text-sm font-bold">
                      Outside syllabus
                    </h3>

                  </div>

                  <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[8px] font-bold text-amber-500">
                    {analysis.analysis.outsideSyllabus.length}
                  </span>

                </div>


                <div className="mt-4 space-y-3">

                  {analysis.analysis.outsideSyllabus.map(
                    (item, index) => (

                      <div
                        key={`${item.title}-${index}`}
                        className="rounded-xl border border-amber-500/10 bg-white/50 p-4 dark:bg-black/10"
                      >

                        <div className="flex items-center justify-between gap-3">

                          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                            {item.title}
                          </p>

                          <span className="text-[8px] text-amber-500">
                            {Math.round(
                              item.confidence * 100
                            )}
                            %
                          </span>

                        </div>

                        <p className="mt-2 text-[10px] leading-5 text-black/50 dark:text-white/50">
                          {item.content}
                        </p>

                        <p className="mt-3 text-[9px] leading-5 text-black/30 dark:text-white/30">
                          {item.reason}
                        </p>

                      </div>

                    )
                  )}

                </div>

              </div>

            )}

          </section>

          {/* EXTRACTED CONTENT */}
          <section className="mt-5 rounded-[28px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/30 dark:text-white/30">
                Source material
              </p>

              <h2 className="mt-1 text-lg font-bold">
                Extracted content
              </h2>
            </div>

            <pre className="mt-5 max-h-[450px] overflow-auto whitespace-pre-wrap rounded-2xl bg-[#f7f7f5] p-5 text-xs leading-6 text-black/60 dark:bg-white/[0.03] dark:text-white/50">
              {analysis.extractedText}
            </pre>

          </section>

        </div>
      )}
      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">

        {/* SUBJECT SELECTOR */}

        <section className="rounded-[28px] bg-[#171717] p-6 text-white dark:bg-[#18191c] md:p-7">

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-white/30">
                Current subject
              </p>

              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                {selectedSubject?.name || "Select a subject"}
              </h2>

              <p className="mt-2 text-xs text-white/40">
                Manage lessons, notes and teaching
                materials for this subject.
              </p>

            </div>

            <div className="w-full lg:w-[280px]">

              <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-white/30">
                Select subject
              </label>

              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  const subjectId = e.target.value;

                  setSelectedSubjectId(subjectId);

                  // Reset content/topic state for the new subject
                  setSearch("");
                  setFilter("All");
                  setPreviewItem(null);
                  setNewTopic("");
                }}
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs text-white outline-none"
              >
                <option value="" className="bg-[#171717]">
                  Select subject
                </option>

                {subjects.map((subject) => (
                  <option
                    key={subject._id}
                    value={subject._id}
                    className="bg-[#171717]"
                  >
                    {subject.name}
                  </option>
                ))}
              </select>

            </div>

          </div>

        </section>

        {/* STATS */}

        <section className="mt-6 grid gap-3 sm:grid-cols-3">

          <StatCard
            label="Total content"
            value={String(
              publishedCount + draftCount,
            )}
            description="For this subject"
          />

          <StatCard
            label="Published"
            value={String(publishedCount)}
            description="Available to students"
          />

          <StatCard
            label="Drafts"
            value={String(draftCount)}
            description="Still being prepared"
          />

        </section>

        {/* CONTENT */}

        <section className="mt-6 rounded-[28px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

          {/* TOP */}

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                Material library
              </p>

              <h2 className="mt-2 text-xl font-bold">
                Teaching content
              </h2>

            </div>

            <div className="flex flex-col gap-2 sm:flex-row">

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search content..."
                className="rounded-xl border border-black/[0.07] bg-[#fafafa] px-4 py-2.5 text-[10px] outline-none focus:border-black/20 dark:border-white/[0.07] dark:bg-white/[0.04]"
              />

              <select
                value={filter}
                onChange={(e) =>
                  setFilter(
                    e.target.value as
                    | "All"
                    | ContentStatus,
                  )
                }
                className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-[10px] outline-none dark:border-white/[0.07] dark:bg-white/[0.04]"
              >
                <option value="All">
                  All content
                </option>

                <option value="Published">
                  Published
                </option>

                <option value="Draft">
                  Drafts
                </option>
              </select>

            </div>

          </div>

          {/* LIST */}

          <div className="mt-7 space-y-3">

            {filteredContent.length === 0 ? (

              <div className="rounded-2xl border border-dashed border-black/[0.08] py-16 text-center dark:border-white/[0.08]">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] dark:bg-white/[0.05]">
                  ◌
                </div>

                <p className="mt-4 text-xs font-semibold">
                  No content found
                </p>

                <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                  Create new material or generate it
                  using AI.
                </p>

              </div>

            ) : (

              filteredContent.map((item) => (

                <div
                  key={item.id}
                  className="rounded-2xl border border-black/[0.05] p-5 transition hover:border-black/[0.12] hover:shadow-sm dark:border-white/[0.05] dark:hover:border-white/[0.12]"
                >

                  <div className="flex flex-col gap-5 xl:flex-row xl:items-center">

                    {/* ICON */}

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black text-[9px] font-bold text-white dark:bg-white dark:text-black">
                      {item.type === "Notes"
                        ? "N"
                        : item.type === "Lesson"
                          ? "L"
                          : "M"}
                    </div>

                    {/* INFO */}

                    <div className="min-w-0 flex-1">

                      <h3 className="text-sm font-semibold">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                        {item.topic}
                      </p>

                    </div>

                    {/* TYPE */}

                    <div className="min-w-[110px]">

                      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Type
                      </p>

                      <p className="mt-1 text-[10px] font-semibold">
                        {item.type}
                      </p>

                    </div>

                    {/* STATUS */}

                    <div className="min-w-[100px]">

                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[9px] font-semibold ${item.status ===
                          "Published"
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                          }`}
                      >
                        {item.status}
                      </span>

                    </div>

                    {/* UPDATED */}

                    <div className="min-w-[80px]">

                      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Updated
                      </p>

                      <p className="mt-1 text-[10px]">
                        {item.updated}
                      </p>

                    </div>

                    {/* ACTIONS */}

                    <div className="flex flex-wrap gap-2">

                      <button
                        onClick={() =>
                          setPreviewItem(item)
                        }
                        className="rounded-xl bg-black/[0.05] px-3 py-2 text-[9px] font-semibold hover:bg-black hover:text-white dark:bg-white/[0.06] dark:hover:bg-white dark:hover:text-black"
                      >
                        Preview
                      </button>

                      <button
                        onClick={() =>
                          togglePublish(item.id)
                        }
                        className="rounded-xl border border-black/[0.07] px-3 py-2 text-[9px] font-semibold dark:border-white/[0.07]"
                      >
                        {item.status ===
                          "Published"
                          ? "Unpublish"
                          : "Publish"}
                      </button>

                    </div>

                  </div>

                </div>

              ))

            )}

          </div>

        </section>

      </div>

      {/* CREATE MODAL */}

      {showCreateModal && (

        <Modal
          title="Create teaching content"
          onClose={() =>
            setShowCreateModal(false)
          }
        >

          <div className="space-y-4">

            <Field
              label="Content title"
              value={newTitle}
              onChange={setNewTitle}
              placeholder="Example: HTML Forms"
            />

            <Field
              label="Topic"
              value={newTopic}
              onChange={setNewTopic}
              placeholder="Example: HTML and Web Structure"
            />

            <div>

              <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                Content type
              </label>

              <select
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value)
                }
                className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-xs outline-none dark:border-white/[0.08] dark:bg-white/[0.05]"
              >
                <option>Lesson</option>
                <option>Notes</option>
                <option>Study Material</option>
                <option>Assignment</option>
                <option>Question Bank</option>
              </select>

            </div>

            <button
              onClick={createContent}
              className="w-full rounded-xl bg-black py-3 text-[10px] font-semibold text-white dark:bg-white dark:text-black"
            >
              Create content
            </button>

          </div>

        </Modal>

      )}

      {/* AI MODAL */}

      {showAIModal && (

        <Modal
          title="Generate content with AI"
          onClose={() =>
            setShowAIModal(false)
          }
        >

          <div>

            <p className="text-xs leading-5 text-black/40 dark:text-white/40">
              Generate teaching material specifically
              for{" "}
              <strong className="text-black dark:text-white">
                {selectedSubject?.name || "select a subject"}
              </strong>
              .
            </p>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">

              {[
                "Lesson",
                "Study Notes",
                "Assignment",
                "Question Bank",
              ].map((type) => (

                <button
                  key={type}
                  className="rounded-xl border border-black/[0.07] p-4 text-left text-[10px] font-semibold transition hover:bg-black hover:text-white dark:border-white/[0.07] dark:hover:bg-white dark:hover:text-black"
                >
                  ✦ {type}
                </button>

              ))}

            </div>

            <textarea
              placeholder="Tell AI what you want to generate..."
              className="mt-5 min-h-[130px] w-full resize-none rounded-xl border border-black/[0.08] p-4 text-xs outline-none dark:border-white/[0.08] dark:bg-white/[0.04]"
            />

            <button className="mt-3 w-full rounded-xl bg-black py-3 text-[10px] font-semibold text-white dark:bg-white dark:text-black">
              Generate →
            </button>

          </div>

        </Modal>

      )}

      {/* PREVIEW MODAL */}

      {previewItem && (

        <Modal
          title={previewItem.title}
          onClose={() =>
            setPreviewItem(null)
          }
        >

          <div className="rounded-2xl bg-[#f7f7f5] p-5 dark:bg-white/[0.04]">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                  {previewItem.type}
                </p>

                <h3 className="mt-1 text-sm font-bold">
                  {previewItem.title}
                </h3>

              </div>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                {previewItem.status}
              </span>

            </div>

            <div className="mt-5 space-y-3 text-xs leading-6 text-black/50 dark:text-white/40">

              <p>
                This is a preview of the teaching
                material.
              </p>

              <p>
                AI-generated content, explanations,
                examples and learning resources for:
              </p>

              <p className="font-semibold text-black dark:text-white">
                {previewItem.topic}
              </p>

            </div>

          </div>

          <div className="mt-4 flex gap-2">

            <button className="flex-1 rounded-xl border border-black/[0.07] py-3 text-[9px] font-semibold dark:border-white/[0.07]">
              Edit
            </button>

            <button className="flex-1 rounded-xl bg-black py-3 text-[9px] font-semibold text-white dark:bg-white dark:text-black">
              Export PDF
            </button>

          </div>

        </Modal>

      )}

    </main>
  );
}


/* STAT CARD */

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#151619]">

      <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/25 dark:text-white/25">
        {label}
      </p>

      <p className="mt-3 text-2xl font-bold">
        {value}
      </p>

      <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
        {description}
      </p>

    </div>
  );
}


/* FIELD */

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div>

      <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
        {label}
      </label>

      <input
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        placeholder={placeholder}
        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-xs outline-none placeholder:text-black/25 dark:border-white/[0.08] dark:bg-white/[0.04] dark:placeholder:text-white/20"
      />

    </div>
  );
}


/* MODAL */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5 backdrop-blur-md">

      <div className="max-h-[90vh] w-full max-w-[550px] overflow-y-auto rounded-[28px] border border-black/[0.08] bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-[#151619] md:p-7">

        <div className="mb-6 flex items-center justify-between">

          <h2 className="text-lg font-bold">
            {title}
          </h2>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.05] text-xs dark:bg-white/[0.06]"
          >
            ×
          </button>

        </div>

        {children}

      </div>

    </div>
  );
}