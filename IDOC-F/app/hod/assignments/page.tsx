"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import {
  getAssignments,
  createAssignment,
  deleteAssignment,
  SubjectAssignment,
} from "@/services/hod/subjectAssignment.service";

import {
  getCourses,
  Course,
} from "@/services/hod/course.service";

import {
  getSubjects,
  Subject,
  updateSubject,
} from "@/services/hod/subjects.service";

import {
  getStaff,
  Staff,
} from "@/services/hod/staff.service";

import { useToast } from "@/components/toast/ToastContext";

type AssignmentRow = {
  subject: Subject;
  assignment?: SubjectAssignment;
};

export default function AssignmentsPage() {
  const { showToast } = useToast();
  const [assignments, setAssignments] = useState<SubjectAssignment[]>([]);
  const [staffMembers, setStaffMembers] = useState<Staff[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editSubjectId, setEditSubjectId] = useState("");

  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedStaff, setSelectedStaff] = useState("");

  const [permissions, setPermissions] = useState({
    syllabus: true,
    teachingPlan: true,
    content: true,
    ai: false,
  });

  const togglePermission = (key: keyof typeof permissions) => {
    setPermissions((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const [editYear, setEditYear] = useState("");
  const [editSemester, setEditSemester] = useState("");

  useEffect(() => {
    loadAssignmentData();
  }, []);

  const loadAssignmentData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [
        assignmentData,
        staffData,
        subjectData,
        courseData,
      ] = await Promise.all([
        getAssignments(),
        getStaff(),
        getSubjects(),
        getCourses(),
      ]);

      setAssignments(assignmentData);
      setStaffMembers(staffData);
      setSubjects(subjectData);
      setCourses(courseData);

    } catch (error) {
      console.error("Failed to load assignment data:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load assignment data"
      );
      showToast({
        type: "error",
        title: "Failed to load data",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const handleCreateAssignment = async () => {
    if (!selectedSubject || !selectedStaff) {
      setError("Please select a subject and staff member.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      await createAssignment(selectedSubject, selectedStaff);

      setShowModal(false);
      setSelectedSubject("");
      setSelectedStaff("");

      await loadAssignmentData();

      setSuccess("Subject assigned to staff successfully.");

      setTimeout(() => {
        setSuccess(null);
      }, 4000);

    } catch (error) {
      console.error("Create assignment error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to create assignment"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSubject = async () => {
    if (!editSubjectId || !editYear || !editSemester) {
      setError("Please fill year and semester.");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      await updateSubject(editSubjectId, {
        year: Number(editYear),
        semester: Number(editSemester),
      });

      setShowModal(false);
      setEditSubjectId("");
      setEditYear("");
      setEditSemester("");
      setEditMode(false);

      await loadAssignmentData();

      showToast({
        type: "success",
        title: "Subject updated",
        message: "Year and semester have been updated.",
      });

    } catch (error) {
      console.error("Update subject error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to update subject"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!window.confirm("Remove this staff assignment?")) return;

    try {
      await deleteAssignment(assignmentId);
      await loadAssignmentData();

      showToast({
        type: "success",
        title: "Assignment removed",
        message: "Staff assignment has been removed.",
      });
    } catch (error) {
      console.error("Delete assignment error:", error);

      showToast({
        type: "error",
        title: "Failed to remove assignment",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  const filteredAssignments = useMemo(() => {
    const rows: AssignmentRow[] = subjects.map((subject) => {
      const assignment = assignments.find((item) => {
        const assignmentSubjectId =
          typeof item.subject === "object"
            ? item.subject?._id
            : item.subject;

        return (
          String(assignmentSubjectId) ===
          String(subject._id) &&
          item.isActive !== false
        );
      });

      return {
        subject,
        assignment,
      };
    });

    return rows
      .filter((row) => {
        const subject = row.subject;

        const searchText = search.toLowerCase();

        const matchesSearch =
          subject.name
            ?.toLowerCase()
            .includes(searchText) ||
          subject.code
            ?.toLowerCase()
            .includes(searchText);

        const matchesSemester =
          semester === "All" ||
          String(subject.semester) ===
          semester.replace("Semester ", "");

        return matchesSearch && matchesSemester;
      })
      .sort(
        (a, b) =>
          a.subject.semester -
          b.subject.semester
      );
  }, [
    subjects,
    assignments,
    search,
    semester,
  ]);

  const totalAssignments = subjects.length;
  const assignedCount = filteredAssignments.filter(
    (row) => row.assignment
  ).length;
  const pendingCount = totalAssignments - assignedCount;
  const allocationComplete =
    totalAssignments > 0
      ? Math.round((assignedCount / totalAssignments) * 100)
      : 0;

  const openEditSubject = (subject: Subject) => {
    setEditMode(true);
    setEditSubjectId(subject._id);
    setEditYear(String(subject.year || ""));
    setEditSemester(String(subject.semester || ""));
    setShowModal(true);
  };

  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">

      {/* TOP BAR */}
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/30">
            Staff management
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Subject assignments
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

      <div className="mx-auto w-full max-w-[1400px] p-5 md:p-10">

        {/* HEADER */}
        <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              Staff allocation

            </div>

            <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
              Assign subjects
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40">
              Assign subjects to staff members, edit subject
              semesters, and manage allocations.
            </p>

          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setError(null);
                setSuccess(null);
                setSelectedSubject("");
                setSelectedStaff("");
                setEditMode(false);
                setEditSubjectId("");
                setEditYear("");
                setEditSemester("");
                setShowModal(true);
              }}
              className="rounded-xl bg-black px-5 py-3 text-xs font-semibold text-white transition hover:-translate-y-0.5"
            >
              + New assignment
            </button>
          </div>

        </section>

        {/* STATS - DYNAMIC */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            [totalAssignments.toString(), "Total subjects"],
            [assignedCount.toString(), "Assigned"],
            [pendingCount.toString(), "Pending"],
            [allocationComplete + "%", "Allocation complete"],
          ].map(([value, label]) => (

            <div
              key={label}
              className="rounded-2xl border border-black/[0.06] bg-white p-5"
            >

              <p className="text-2xl font-bold tracking-[-0.04em]">
                {value}
              </p>

              <p className="mt-2 text-xs text-black/40">
                {label}
              </p>

            </div>

          ))}

        </section>

        {/* FILTERS */}
        <section className="mt-8 flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 md:flex-row">

          <div className="relative flex-1">

            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-black/25">
              ⌕
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search class, subject or staff..."
              className="h-11 w-full rounded-xl bg-[#f6f6f7] pl-10 pr-4 text-xs outline-none placeholder:text-black/25 focus:ring-2 focus:ring-black/5"
            />

          </div>

          <div className="flex rounded-xl bg-[#f6f6f7] p-1">

            {["All", "Semester 1", "Semester 2"].map((item) => (

              <button
                key={item}
                onClick={() => setSemester(item)}
                className={`rounded-lg px-4 py-2.5 text-[10px] font-semibold transition ${semester === item
                  ? "bg-white text-black shadow-sm"
                  : "text-black/35"
                  }`}
              >
                {item}
              </button>

            ))}

          </div>

        </section>

        {/* ASSIGNMENT TABLE */}
        <section className="mt-6 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Allocation
              </p>

              <h2 className="mt-2 text-xl font-semibold">
                Subject assignments
              </h2>

            </div>

            <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold text-black/40">
              {filteredAssignments.length} records
            </span>

          </div>

          <div className="mt-7 overflow-x-auto">

            <table className="w-full min-w-[850px]">

              <thead>
                <tr className="border-b border-black/[0.06] text-left">

                  <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Class
                  </th>

                  <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Subject
                  </th>

                  <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Year / Sem
                  </th>

                  <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Staff
                  </th>

                  <th className="pb-3 text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Status
                  </th>

                  <th className="pb-3 text-right text-[9px] uppercase tracking-[0.12em] text-black/25">
                    Action
                  </th>

                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-16 text-center text-xs text-black/30"
                    >
                      Loading subjects...
                    </td>
                  </tr>
                ) : filteredAssignments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-16 text-center text-xs text-black/30"
                    >
                      No subjects found.
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((row) => {
                    const subject = row.subject;
                    const assignment = row.assignment;

                    const staff = assignment?.staff;

const [permissions, setPermissions] = useState({
    syllabus: true,
    teachingPlan: true,
    content: true,
    ai: false,
  });

  const togglePermission = (key: keyof typeof permissions) => {
    setPermissions((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  return (
                      <tr
                        key={subject._id}
                        className="border-b border-black/[0.05] last:border-0"
                      >

                        {/* CLASS */}
                        <td className="py-5">
                          <p className="text-xs font-semibold">
                            {subject.class?.name || "—"}
                          </p>

                          <p className="mt-1 text-[9px] text-black/25">
                            {subject.class?.academicYear || ""}
                          </p>
                        </td>

                        {/* SUBJECT */}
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

                        {/* YEAR / SEM */}
                        <td className="py-5">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditSubject(subject)}
                              className="text-[9px] text-black/40 hover:text-black underline underline-offset-4"
                            >
                              Edit
                            </button>
                            <span className="text-xs font-medium">
                              Y{subject.year} · S{subject.semester}
                            </span>
                          </div>
                        </td>

                        {/* STAFF */}
                        <td className="py-5">

                          {staff ? (
                            <div className="flex items-center gap-3">

                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-[10px] font-bold text-white">
                                {staff.name
                                  ?.charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <p className="text-xs font-medium">
                                  {staff.name}
                                </p>

                                <p className="mt-1 text-[9px] text-black/25">
                                  {staff.email}
                                </p>
                              </div>

                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-orange-600">
                              + Assign staff
                            </span>
                          )}

                        </td>

                        {/* STATUS */}
                        <td className="py-5">

                          {assignment ? (
                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[9px] font-semibold text-emerald-600">
                              Assigned
                            </span>
                          ) : (
                            <span className="rounded-full bg-orange-50 px-3 py-1.5 text-[9px] font-semibold text-orange-600">
                              Pending
                            </span>
                          )}

                        </td>

                        {/* ACTION */}
                        <td className="py-5">
                          <div className="flex gap-1">

                            <button
                              onClick={() => {
                                setSelectedSubject(subject._id);

                                if (staff?._id) {
                                  setSelectedStaff(staff._id);
                                } else {
                                  setSelectedStaff("");
                                }

                                setEditMode(false);
                                setShowModal(true);
                              }}
                              className="rounded-xl bg-black/[0.04] px-3 py-2 text-[10px] font-semibold hover:bg-black/[0.08]"
                            >
                              {assignment ? "Manage" : "Assign"}
                            </button>

                            {assignment && (
                              <button
                                onClick={() =>
                                  handleDeleteAssignment(assignment._id)
                                }
                                className="rounded-xl bg-black/[0.04] px-3 py-2 text-[10px] font-semibold text-red-600 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            )}

                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>

            </table>

          </div>

        </section>

        {/* STAFF WORKLOAD */}
        <section className="mt-6 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

          <div>

            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
              Workload
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              Staff allocation overview
            </h2>

            <p className="mt-2 text-xs text-black/35">
              Check staff workload before assigning another subject.
            </p>

          </div>

          <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-4">

            {staffMembers.map((person) => {
              const subjectCount = assignments.filter(
                (assignment) =>
                  assignment.staff?._id === person._id
              ).length;

              const workload =
                subjectCount >= 5
                  ? "Heavy"
                  : subjectCount >= 3
                    ? "Moderate"
                    : "Light";

              return (
                <div
                  key={person._id}
                  className="rounded-2xl border border-black/[0.05] p-4"
                >
                  <div className="flex items-center gap-3">

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-[10px] font-bold text-white">
                      {person.name.charAt(0)}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {person.name}
                      </p>

                      <p className="mt-1 text-[9px] text-black/30">
                        {person.role}
                      </p>
                    </div>

                  </div>

                  <div className="mt-5 flex items-center justify-between">

                    <span className="text-[10px] text-black/35">
                      Current workload
                    </span>

                    <span
                      className={`text-[10px] font-semibold ${workload === "Heavy"
                        ? "text-orange-600"
                        : workload === "Light"
                          ? "text-emerald-600"
                          : "text-black/60"
                        }`}
                    >
                      {workload} · {subjectCount} subjects
                    </span>

                  </div>
                </div>
              );
            })}

          </div>

        </section>

      </div>

      {/* ASSIGNMENT / EDIT MODAL */}
      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-2xl">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-[10px] font-semibold uppercase tracking-wider text-black/30">
                  {editMode ? "Edit subject" : "Staff allocation"}
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  {editMode ? "Edit subject year/semester" : "Assign subject"}
                </h2>

                <p className="mt-1 text-xs text-black/35">
                  {editMode
                    ? "Change the academic year and semester for this subject."
                    : "Give a staff member access to a subject for a class."}
                </p>

              </div>

              <button
                onClick={() => setShowModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/[0.04] text-xs"
              >
                ×
              </button>

            </div>

            {editMode ? (
              <>
                {/* EDIT YEAR / SEMESTER */}
                <div className="mt-5 space-y-4">

                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                      Academic year
                    </label>

                    <select
                      value={editYear}
                      onChange={(event) => setEditYear(event.target.value)}
                      className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                    >
                      <option value="">Select year</option>
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                      Semester
                    </label>

                    <select
                      value={editSemester}
                      onChange={(event) => setEditSemester(event.target.value)}
                      className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                    >
                      <option value="">Select semester</option>
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
                    </select>
                  </div>

                </div>

                <div className="mt-7 flex justify-end gap-2">

                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 rounded-xl border border-black/[0.08] py-3 text-xs font-semibold"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleUpdateSubject}
                    disabled={saving || !editYear || !editSemester}
                    className="flex-1 rounded-xl bg-black py-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    {saving ? "Updating..." : "Update subject"}
                  </button>

                </div>
                </>
            ) : (
              <>
                {/* SUBJECT */}
                <div className="mt-5">

                  <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                    Subject
                  </label>

                  <select
                    value={selectedSubject}
                    onChange={(event) => setSelectedSubject(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                  >

                    <option value="">
                      Select subject
                    </option>

                    {subjects.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name} · {item.code}
                      </option>
                    ))}

                  </select>

                </div>

                {/* STAFF */}
                <div className="mt-5">

                  <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                    Staff member
                  </label>

                  <select
                    value={selectedStaff}
                    onChange={(event) => setSelectedStaff(event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                  >

                    <option value="">
                      Select staff
                    </option>

                    {staffMembers.map((item) => (
                      <option
                        key={item._id}
                        value={item._id}
                      >
                        {item.name}
                      </option>
                    ))}

                  </select>

                </div>

                {/* PERMISSIONS */}
                <div className="mt-6">

                  <p className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                    Staff permissions
                  </p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">

                    {[
                      ["syllabus", "View syllabus"],
                      ["teachingPlan", "Create teaching plans"],
                      ["content", "Add learning content"],
                      ["ai", "Use AI Teaching Studio"],
                    ].map(([key, label]) => (

                      <button
                        key={key}
                        onClick={() =>
                          togglePermission(
                            key as keyof typeof permissions,
                          )
                        }
                        className="flex items-center gap-3 rounded-xl border border-black/[0.06] p-3 text-left"
                      >

                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md text-[9px] ${permissions[key as keyof typeof permissions]
                            ? "bg-black text-white"
                            : "bg-black/[0.04] text-transparent"
                            }`}
                        >
                          ✓
                        </span>

                        <span className="text-[10px] font-medium">
                          {label}
                        </span>

                      </button>

                    ))}

                  </div>

                </div>

                {/* BUTTONS */}
                <div className="mt-7 flex gap-2">

                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 rounded-xl border border-black/[0.08] py-3 text-xs font-semibold"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={() => {
                      handleCreateAssignment();
                      setShowModal(false);
                    }}
                    className="flex-1 rounded-xl bg-black py-3 text-xs font-semibold text-white"
                  >
                    Create assignment
                  </button>

                </div>
                </>
            )}

          </div>

        </div>

      )}

    </main>
  );
}
