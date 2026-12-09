"use client";

import { Suspense, useEffect, useState } from "react";
import { apiClient } from "@/lib/apiClient";
import { useSearchParams } from "next/navigation";

type Material = { _id: string; title: string; description?: string; type: string; unit?: string; academicYear?: string; semester?: number; verified?: boolean; updatedAt: string; versions?: { mimeType: string; version: number }[]; questions?: { _id: string; prompt: string; answer?: string; kind?: string; unit?: string }[]; subject?: { _id?: string; name: string; code: string }; class?: { name: string; section?: string }; uploadedBy?: { name: string } };

const categories = ["", "question-papers", "pdf-notes", "document", "important-questions", "question-bank", "past-paper", "model-paper", "presentation", "study-material", "reference", "assignment", "other"];

function MaterialsContent() {
  const searchParams = useSearchParams();
  const savedOnly = searchParams.get("saved") === "true";
  const [materials, setMaterials] = useState<Material[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState(searchParams.get("type") || "");
  const [semester, setSemester] = useState(""); const [unit, setUnit] = useState("");
  const [academicYear, setAcademicYear] = useState(""); const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { setType(searchParams.get("type") || ""); }, [searchParams]);
  useEffect(() => {
    let live = true;
    setLoading(true); setError("");
    Promise.all([apiClient(`/api/academic-materials?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(type ? { type } : {}), ...(semester ? { semester } : {}), ...(unit ? { unit } : {}), ...(academicYear ? { academicYear } : {}), ...(subjectId ? { subjectId } : {}) })}`), apiClient("/api/academic-materials/bookmarks")])
      .then(([result, saved]) => { if (live) { const ids = (saved.bookmarks || []).map((b: any) => b.material?._id).filter(Boolean); setBookmarks(ids); setMaterials(savedOnly ? (result.materials || []).filter((m: Material) => ids.includes(m._id)) : (result.materials || [])); } })
      .catch(e => { if (live) setError(e.message || "Could not load materials"); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [query, type, semester, unit, academicYear, subjectId, savedOnly]);

  async function download(id: string, title: string) {
    try {
      const blob = await apiClient(`/api/academic-materials/${id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = title; anchor.click(); URL.revokeObjectURL(url);
    } catch (e: any) { setError(e.message || "Download failed"); }
  }
  async function preview(id: string) {
    try { const blob = await apiClient(`/api/academic-materials/${id}/download?preview=true`, { responseType: "blob" }); window.open(URL.createObjectURL(blob), "_blank", "noopener,noreferrer"); }
    catch (e: any) { setError(e.message || "Preview failed"); }
  }
  async function toggleBookmark(id: string) {
    const saved = bookmarks.includes(id);
    try { await apiClient(`/api/academic-materials/${id}/bookmark`, { method: saved ? "DELETE" : "POST" }); setBookmarks(current => saved ? current.filter(x => x !== id) : [...current, id]); }
    catch (e: any) { setError(e.message || "Could not update bookmark"); }
  }

  return <main className="mx-auto max-w-6xl px-6 py-10">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">Academic library</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Materials for your studies</h1><p className="mt-2 text-sm text-black/55 dark:text-white/55">Notes, questions and course documents shared with your class.</p></div>
      <span className="rounded-full bg-black/[.04] px-3 py-1.5 text-sm dark:bg-white/[.08]">{materials.length} resources</span>
    </div>
    <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <input aria-label="Search materials" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title, subject or unit" className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 dark:border-white/10 dark:bg-white/[.04]" />
      <select aria-label="Filter by category" value={type} onChange={e => setType(e.target.value)} className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#141518]">{categories.map(c => <option key={c} value={c}>{c ? c.replaceAll("-", " ") : "All categories"}</option>)}</select>
      <select aria-label="Filter by semester" value={semester} onChange={e => setSemester(e.target.value)} className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#141518]"><option value="">All semesters</option>{Array.from({ length: 8 }, (_, i) => <option key={i + 1} value={i + 1}>Semester {i + 1}</option>)}</select>
      <input aria-label="Filter by unit" value={unit} onChange={e => setUnit(e.target.value)} placeholder="Unit or topic" className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none dark:border-white/10 dark:bg-white/[.04]" />
      <input aria-label="Filter by academic year" value={academicYear} onChange={e => setAcademicYear(e.target.value)} placeholder="Academic year" className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none dark:border-white/10 dark:bg-white/[.04]" />
      <select aria-label="Filter by subject" value={subjectId} onChange={e => setSubjectId(e.target.value)} className="rounded-xl border border-black/10 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#141518]"><option value="">All subjects</option>{Array.from(new Map(materials.filter(item => item.subject?._id).map(item => [item.subject!._id!, item.subject!])).values()).map(subject => <option key={subject._id} value={subject._id}>{subject.name}</option>)}</select>
    </div>
    {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="py-16 text-center text-sm text-black/50">Loading your library…</p> : materials.length === 0 ? <div className="rounded-2xl border border-dashed border-black/15 px-6 py-16 text-center dark:border-white/15"><h2 className="font-medium">No materials found</h2><p className="mt-2 text-sm text-black/50">Try a different search or category.</p></div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{materials.map(item => <article key={item._id} className="flex min-h-52 flex-col rounded-2xl border border-black/[.08] bg-white p-5 shadow-sm dark:border-white/[.08] dark:bg-white/[.035]"><div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-medium capitalize text-teal-800 dark:bg-teal-400/10 dark:text-teal-200">{item.type.replaceAll("-", " ")}</span><div className="flex items-center gap-2">{item.verified ? <span title="Staff verified" className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">✓ Staff verified</span> : ["important-questions", "question-bank", "past-paper", "model-paper"].includes(item.type) ? <span className="text-[10px] text-muted">Not staff verified</span> : null}<span className="text-xs text-black/40 dark:text-white/40">{new Date(item.updatedAt).toLocaleDateString()}</span></div></div><h2 className="mt-4 text-lg font-semibold leading-snug">{item.title}</h2>{item.description && <p className="mt-2 line-clamp-2 text-sm text-black/55 dark:text-white/55">{item.description}</p>}<p className="mt-3 text-xs text-black/45 dark:text-white/45">{item.subject?.name || "Subject"}{item.semester ? ` · Semester ${item.semester}` : ""}{item.unit ? ` · ${item.unit}` : ""}{item.academicYear ? ` · ${item.academicYear}` : ""}{item.class?.section ? ` · Section ${item.class.section}` : ""}</p>{item.questions?.length ? <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">{item.questions.slice(0, 5).map(question => <li key={question._id}>{question.prompt}{question.unit && <span className="ml-2 text-xs text-black/45">{question.unit}</span>}</li>)}</ol> : null}<div className="mt-auto flex items-center justify-between pt-5"><button onClick={() => toggleBookmark(item._id)} className="text-xs font-medium text-teal-800 dark:text-teal-200">{bookmarks.includes(item._id) ? "♥ Saved" : "♡ Save"}</button><div className="flex gap-2">{item.versions?.at(-1)?.mimeType === "application/pdf" && <button onClick={() => preview(item._id)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-medium dark:border-white/15">Preview</button>}{!!item.versions?.length && <button onClick={() => download(item._id, item.title)} className="rounded-lg bg-[#111216] px-3 py-2 text-xs font-medium text-white transition hover:bg-teal-800 dark:bg-white dark:text-black">Download</button>}</div></div></article>)}</div>}
  </main>;
}

export default function MaterialsPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl px-6 py-10"><p className="py-16 text-center text-sm text-black/50">Loading your library…</p></main>}>
      <MaterialsContent />
    </Suspense>
  );
}
