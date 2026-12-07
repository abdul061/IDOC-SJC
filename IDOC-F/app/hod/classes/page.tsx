"use client";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useState, useMemo, useEffect, useCallback } from "react";
import { createClass, getHodClasses, HodClass, updateClass, deleteClass } from "@/services/hod/class.service";
import { getCourses, Course } from "@/services/course.service";
import { useToast } from "@/components/toast/ToastContext";

const mentors = [
    "Dr. Priya",
    "Prof. Kumar",
    "Dr. Arun",
    "Dr. Meena",
    "Prof. Raj",
];

export default function ClassesPage() {
    const [classes, setClasses] = useState<HodClass[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [className, setClassName] = useState("");
    const [course, setCourse] = useState("");
    const [semester, setSemester] = useState("");
    const [semesterFilter, setSemesterFilter] = useState("All");
    const [section, setSection] = useState("");
    const [strength, setStrength] = useState("");
    const [mentor, setMentor] = useState("");
    const [year, setYear] = useState("");
    const [academicYear, setAcademicYear] = useState("");
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);
    const [search, setSearch] = useState("");

    // Promote semester state
    const [promoteVisible, setPromoteVisible] = useState(false);
    const [promoteError, setPromoteError] = useState<string | null>(null);
    const [promoteSuccess, setPromoteSuccess] = useState<string | null>(null);


    const [editVisible, setEditVisible] = useState(false);
    const [editClass, setEditClass] = useState<any>(null);
    const [editName, setEditName] = useState("");
    const [editCourse, setEditCourse] = useState("");
    const [editSemester, setEditSemester] = useState("");
    const [editAcademicYear, setEditAcademicYear] = useState("");
    const [editSection, setEditSection] = useState("");
    const [editError, setEditError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [selectedClass, setSelectedClass] = useState<any>(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [courses, setCourses] = useState<Course[]>([]);
    const { showToast } = useToast();

    // Mentor assignment modal state
    const [mentorModalClass, setMentorModalClass] = useState<HodClass | null>(null);
    const [selectedMentor, setSelectedMentor] = useState("");

    useEffect(() => {
        const loadCourses = async () => {
            try {
                const data = await getCourses();
                setCourses(data);
            } catch (error) {
                console.error("Failed to load courses:", error);
            }
        };

        loadCourses();
    }, [])

    const filteredClasses = classes.filter((item) => {
        const matchesSemester = semesterFilter === "All" || item.semester === Number(semesterFilter.replace("Semester ", ""));

        const matchesSearch = item.name
            .toLowerCase()
            .includes(search.toLowerCase());

        return matchesSemester && matchesSearch;
    });
    const loadClasses = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const data = await getHodClasses();

            setClasses(data);
        } catch (error) {
            console.error("Failed to load classes:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to load classes"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadClasses();
    }, [loadClasses]);
    const handleCreateClass = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        try {
            setCreating(true);
            setCreateError(null);

            if (
                !className.trim() ||
                !course ||
                !semester ||
                !section.trim()
            ) {
                setCreateError(
                    "Please fill all required fields."
                );
                return;
            }

            const newClass = await createClass({
                name: className.trim(),
                course,
                year: Number(year),
                semester: Number(semester),
                academicYear: academicYear.trim(),
                section: section.trim().toUpperCase(),
                strength: Number(strength) || 0,
                mentor: mentor || undefined,
            });

            console.log("CLASS CREATED:", newClass);

            // Immediately show the new class
            setClasses((prev) => [newClass, ...prev]);

            // Reset form
            setClassName("");
            setCourse("");
            setSemester("");
            setSection("");
            setStrength("");
            setMentor("");

            setIsCreateModalOpen(false);
        } catch (error) {
            console.error("Create class error:", error);

            setCreateError(
                error instanceof Error
                    ? error.message
                    : "Failed to create class"
            );
        } finally {
            setCreating(false);
        }
    };

    const handleAssignMentor = async () => {
        if (!mentorModalClass || !selectedMentor) {
            setCreateError("Please select a mentor.");
            return;
        }

        try {
            setCreating(true);
            setCreateError(null);

            await updateClass(mentorModalClass._id, {
                mentor: selectedMentor,
            });

            setShowModal(false);
            setMentorModalClass(null);
            setSelectedMentor("");

            await loadClasses();

            showToast({
                type: "success",
                title: "Mentor assigned",
                message: "Mentor has been assigned to the class.",
            });

        } catch (error) {
            console.error("Assign mentor error:", error);

            setCreateError(
                error instanceof Error
                    ? error.message
                    : "Failed to assign mentor"
            );
        } finally {
            setCreating(false);
        }
    };

    // Handle promote semester
    const handlePromoteSemester = async (classId: string) => {
        try {
            setPromoteError(null);
            setPromoteSuccess(null);

            const classData = classes.find((c) => c._id === classId);
            if (!classData) return;

            // Check if class is in final semester
            if (classData.semester >= 4) {
                setPromoteError("Cannot promote a class that is already in its final semester (Semester 4).");
                showToast({
                    type: "error",
                    title: "Promotion failed",
                    message: "This is the end of the programme for this class.",
                });
                return;
            }

            showToast({
                type: "success",
                title: "Semester promoted",
                message: "Class has been promoted to the next semester successfully.",
            });

            await loadClasses();
            setPromoteVisible(false);
        } catch (error: any) {
            setPromoteError(
                error instanceof Error
                    ? error.message
                    : "Failed to promote semester"
            );
            showToast({
                type: "error",
                title: "Promotion failed",
                message: error instanceof Error ? error.message : "Something went wrong",
            });
        }
    };

    // Handle edit class
    const handleEditClass = (classId: string) => {
        try {
            setEditError(null);

            const classData = classes.find((c) => c._id === classId);
            if (!classData) return;

            setEditClass(classData);
            setEditName(classData.name);
            setEditCourse(classData.course ? (typeof classData.course === "object" ? classData.course.name : String(classData.course)) : "");
            setEditSemester(String(classData.semester));
            setEditAcademicYear(classData.academicYear || "");
            setEditSection(classData.section || "");
            setEditVisible(true);
        } catch (error) {
            setEditError(
                error instanceof Error
                    ? error.message
                    : "Failed to load class details"
            );
        }
    };

    // Handle update class
    const handleUpdateClass = async (classId: string) => {
        try {
            setEditError(null);

            if (!editName.trim() || !editCourse || !editSemester || !editSection.trim()) {
                setEditError("Please fill all required fields.");
                return;
            }

            await updateClass(editClass!._id, {
                name: editName.trim(),
                course: editCourse.trim() !== "" ? { _id: "", name: editCourse, code: "" } : undefined,
                semester: Number(editSemester),
                academicYear: editAcademicYear.trim(),
                section: editSection.trim().toUpperCase(),
            });

            showToast({
                type: "success",
                title: "Class updated",
                message: "Class details have been updated successfully.",
            });

            await loadClasses();
            setEditVisible(false);
        } catch (error: any) {
            setEditError(
                error instanceof Error
                    ? error.message
                    : "Failed to update class"
            );
        }
    };

    // Handle delete class
    const handleDeleteClass = async (classId: string) => {
        try {
            const classData = classes.find((c) => c._id === classId);
            if (!classData) return;

            // Check for dependent records
            if (classData.strength && classData.strength > 0) {
                setEditError(
                    `Cannot delete class "${classData.name}" (${classData.strength} student(s) enrolled). These records cannot be orphaned. Consider archiving the class instead.`
                );
                showToast({
                    type: "error",
                    title: "Cannot delete class",
                    message: `Class has ${classData.strength} student(s) enrolled. These records cannot be orphaned.`,
                });
                return;
            }

            await deleteClass(classId);

            showToast({
                type: "success",
                title: "Class deleted",
                message: "Class has been deactivated successfully.",
            });

            await loadClasses();
        } catch (error: any) {
            setEditError(
                error instanceof Error
                    ? error.message
                    : "Failed to delete class"
            );
            showToast({
                type: "error",
                title: "Deletion failed",
                message: error instanceof Error ? error.message : "Something went wrong",
            });
        }
    };

    // Class action menu definitions
    const classActions = [
        {
            label: "View Details",
            onClick: (classId: string) => {
                showToast({
                    type: "info",
                    title: "View Details",
                    message: "Class details view coming soon.",
                });
            },
        },
        {
            label: "Edit Class",
            onClick: (classId: string) => handleEditClass(classId),
            disabled: false,
        },
        {
            label: "Promote Semester",
            onClick: (classId: string) => handlePromoteSemester(classId),
            disabled: false,
        },
        {
            label: "Delete Class",
            onClick: (classId: string) => handleDeleteClass(classId),
            disabled: false,
            danger: true,
        },
    ];

    const openMentorModal = (item: any) => {
        setSelectedClass(item);
        setSelectedMentor(item.mentor || "");
        setShowModal(true);
    };
    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#f4f5f7]">
                <p className="text-sm text-black/40">
                    Loading classes...
                </p>
            </main>
        );
    }
    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#f4f5f7]">
                <div className="text-center">
                    <p className="text-sm font-semibold">
                        Failed to load classes
                    </p>

                    <p className="mt-2 text-xs text-red-500">
                        {error}
                    </p>
                </div>
            </main>
        );
    }
    return (
        <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">
            {/* TOP BAR */}
            <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/30">
                        Academic management
                    </p>

                    <h1 className="mt-1 text-sm font-semibold">
                        Classes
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

                {/* PAGE HEADER */}
                <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Academic year 2026–27
                        </div>

                        <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
                            Classes
                        </h2>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-black/40">
                            Manage classes, mentors, students and academic progress
                            across the department.
                        </p>
                    </div>

                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="rounded-xl bg-black px-5 py-3 text-xs font-semibold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-black"
                    >
                        + Create class
                    </button>
                </section>

                {/* SUMMARY */}
                <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                        [classes.length.toString(), "Total classes"],

                        [
                            classes
                                .reduce(
                                    (total, item) =>
                                        total + (item.strength || 0),
                                    0
                                )
                                .toString(),
                            "Total students",
                        ],

                        [
                            classes
                                .filter(
                                    (item) =>
                                        item.mentor &&
                                        item.mentor.trim() !== ""
                                )
                                .length.toString(),
                            "Assigned mentors",
                        ],

                        [
                            classes.length > 0
                                ? "—"
                                : "0%",
                            "Average progress",
                        ],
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

                {/* FILTER BAR */}
                <section className="mt-8 flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 md:flex-row">

                    <div className="relative flex-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-black/25">
                            ⌕
                        </span>

                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search classes..."
                            className="h-11 w-full rounded-xl bg-[#f6f6f7] pl-10 pr-4 text-xs outline-none placeholder:text-black/25 focus:ring-2 focus:ring-black/5"
                        />
                    </div>

                    <div className="flex rounded-xl bg-[#f6f6f7] p-1">

                        {["All", "Semester 1", "Semester 2"].map((item) => (
                            <button
                                key={item}
                                onClick={() => setSemesterFilter(item)}
                                className={`rounded-lg px-4 py-2.5 text-[10px] font-semibold transition ${semesterFilter === item
                                    ? "bg-white text-black shadow-sm"
                                    : "text-black/35"
                                    }`}
                            >
                                {item}
                            </button>
                        ))}

                    </div>
                </section>

                {/* CLASS LIST */}
                <section className="mt-6 rounded-[28px] border border-black/[0.06] bg-white p-6 md:p-7">

                    <div className="flex items-center justify-between">

                        <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                                Department classes
                            </p>

                            <h2 className="mt-2 text-xl font-semibold">
                                All classes
                            </h2>
                        </div>

                        <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold text-black/40">
                            {filteredClasses.length} classes
                        </span>

                    </div>

                    <div className="mt-7 space-y-3">

                        {filteredClasses.map((item) => (

                            <div
                                key={item._id}
                                className="group rounded-2xl border border-black/[0.05] p-5 transition hover:border-black/[0.12] hover:shadow-sm"
                            >

                                <div className="flex flex-col gap-5 lg:flex-row lg:items-center">

                                    {/* CLASS */}
                                    <div className="flex min-w-[230px] flex-1 items-center gap-4">

                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-black text-xs font-bold text-white">
                                            {item.name.split("-")[1]?.trim()}
                                        </div>

                                        <div>
                                            <h3 className="text-sm font-semibold">
                                                {item.name}
                                            </h3>

                                            <p className="mt-1 text-[10px] text-black/30">
                                                {typeof item.course === "object"
                                                    ? item.course.name
                                                    : item.course} · {item.semester}
                                            </p>
                                        </div>

                                    </div>

                                    {/* STUDENTS */}
                                    <div className="min-w-[100px]">
                                        <p className="text-[9px] uppercase tracking-wider text-black/25">
                                            Students
                                        </p>

                                        <p className="mt-1 text-sm font-semibold">
                                            {item.strength || 0}
                                        </p>
                                    </div>

                                    {/* PROGRESS */}
                                    {/* <div className="min-w-[180px]">

                                        <div className="flex justify-between">

                                            <p className="text-[9px] uppercase tracking-wider text-black/25">
                                                Progresshateeeeeeeeeeeeeeeeeeeeeeeeeaheear31V2325BG
                                            </p>

                                            <span className="text-[10px] font-semibold">
                                                {item.progress}%
                                            </span>

                                        </div>

                                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">

                                            <div
                                                className="h-full rounded-full bg-black"
                                                style={{
                                                    width: `${item.progress}%`,
                                                }}
                                            />

                                        </div>

                                    </div> */}

                                    {/* MENTOR */}
                                    <div className="min-w-[160px]">

                                        <p className="text-[9px] uppercase tracking-wider text-black/25">
                                            Mentor
                                        </p>

                                        <button
                                            onClick={() => openMentorModal(item)}
                                            className="mt-1 text-xs font-semibold transition hover:underline"
                                        >
                                            {item.mentor}
                                        </button>

                                    </div>

                                    {/* ACTIVITY */}
                                    {/* <div>

                                        <span
                                            className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${item.activity === "High"
                                                ? "bg-emerald-50 text-emerald-600"
                                                : item.activity === "Medium"
                                                    ? "bg-amber-50 text-amber-600"
                                                    : "bg-red-50 text-red-600"
                                                }`}
                                        >
                                            {item.activity}
                                        </span>

                                    </div> */}

                                    {/* ACTION */}

                                    {/* ACTIONS */}

                                    {/* MODERN CLASS ACTIONS */}
                                    <div className="flex items-center gap-2">

                                        {/* VIEW */}
                                        <button
                                            onClick={() => {
                                                setSelectedClass(item);
                                                setShowModal(true);
                                            }}
                                            title="View Class"
                                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-600 hover:text-white hover:shadow-lg hover:shadow-blue-500/20 active:scale-95"
                                        >
                                            <Eye size={17} />
                                        </button>

                                        {/* EDIT */}
                                        <button
                                            onClick={() => handleEditClass(item._id)}
                                            title="Edit Class"
                                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-100 bg-amber-50 text-amber-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-500 hover:text-white hover:shadow-lg hover:shadow-amber-500/20 active:scale-95"
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        {/* DELETE */}
                                        <button
                                            onClick={() => {
                                                if (window.confirm(`Are you sure you want to delete ${item.name}?`)) {
                                                    handleDeleteClass(item._id);
                                                }
                                            }}
                                            title="Delete Class"
                                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-500 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-500 hover:text-white hover:shadow-lg hover:shadow-red-500/20 active:scale-95"
                                        >
                                            <Trash2 size={16} />
                                        </button>

                                    </div>


                                </div>

                            </div>

                        ))}

                        {filteredClasses.length === 0 && (
                            <div className="py-16 text-center">
                                <p className="text-sm font-semibold">
                                    No classes found
                                </p>

                                <p className="mt-2 text-xs text-black/30">
                                    Try another search or semester.
                                </p>
                            </div>
                        )}

                    </div>
                </section>

                {/* MENTOR ASSIGNMENT INFO */}
                <section className="mt-6 grid gap-6 md:grid-cols-2">

                    <div className="rounded-[28px] border border-black/[0.06] bg-[#111216] p-6 text-white md:p-7">

                        <div className="flex items-start justify-between">

                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/30">
                                    Class mentoring
                                </p>

                                <h2 className="mt-2 text-xl font-semibold">
                                    Mentor coverage
                                </h2>
                            </div>

                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-xs">
                                ◎
                            </div>

                        </div>

                        <div className="mt-7">

                            <div className="flex items-end justify-between">
                                <span className="text-4xl font-bold tracking-[-0.05em]">
                                    80%
                                </span>

                                <span className="text-[10px] text-white/35">
                                    4 of 5 classes
                                </span>
                            </div>

                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">

                                <div className="h-full w-[80%] rounded-full bg-white" />

                            </div>

                            <p className="mt-4 text-xs leading-5 text-white/35">
                                One class currently has no mentor assigned.
                                Assigning a mentor helps maintain overall student
                                coordination and progress.
                            </p>

                            <button className="mt-6 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-black">
                                Assign missing mentor →
                            </button>

                        </div>

                    </div>

                    <div className="rounded-[28px] border border-orange-500/10 bg-orange-50 p-6 md:p-7">

                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                            !
                        </div>

                        <h2 className="mt-5 text-xl font-bold text-orange-950">
                            Class requiring attention
                        </h2>

                        <p className="mt-2 text-xs leading-5 text-orange-950/45">
                            MSc IT - B has low academic activity and currently
                            has no assigned mentor.
                        </p>

                        <div className="mt-6 rounded-2xl bg-white/60 p-4">

                            <div className="flex justify-between">

                                <span className="text-xs font-semibold text-orange-950">
                                    MSc IT - B
                                </span>

                                <span className="text-xs font-bold text-orange-600">
                                    61%
                                </span>

                            </div>

                            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-orange-100">

                                <div className="h-full w-[61%] rounded-full bg-orange-500" />

                            </div>

                            <p className="mt-3 text-[10px] text-orange-950/40">
                                34 students · Low activity · Mentor not assigned
                            </p>

                        </div>

                        <button
                            onClick={() => {
                                if (classes.length > 0) {
                                    setSelectedClass(classes[0]);
                                    setShowModal(true);
                                }
                            }}
                            className="mt-5 rounded-xl bg-orange-950 px-4 py-3 text-xs font-semibold text-white"
                        >
                            Assign mentor
                        </button>

                    </div>

                </section>

            </div>

            {/* ASSIGN MENTOR MODAL */}
            {showModal && selectedClass && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-sm">

                    <div className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl">

                        <div className="flex items-start justify-between">

                            <div>

                                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                                    Class mentor
                                </p>

                                <h2 className="mt-2 text-xl font-bold">
                                    Assign mentor
                                </h2>

                                <p className="mt-1 text-xs text-black/35">
                                    {selectedClass.name} · {selectedClass.semester}
                                </p>

                            </div>

                            <button
                                onClick={() => setShowModal(false)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/[0.04] text-xs"
                            >
                                ×
                            </button>

                        </div>

                        <div className="mt-7">

                            <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                                Select mentor
                            </label>

                            <select className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black">
                                <option value="">
                                    Choose a staff member
                                </option>

                                {mentors.map((mentor) => (
                                    <option key={mentor} value={mentor}>
                                        {mentor}
                                    </option>
                                ))}

                            </select>

                        </div>

                        <div className="mt-7 flex gap-2">

                            <button
                                onClick={() => setShowModal(false)}
                                className="flex-1 rounded-xl border border-black/[0.08] py-3 text-xs font-semibold"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleAssignMentor}
                                disabled={creating || !selectedMentor}
                                className="flex-1 rounded-xl bg-black py-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {creating ? "Assigning..." : "Assign mentor"}
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* Create class modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-md">
                    <div className="w-full max-w-lg rounded-3xl border border-black/[0.06] bg-white p-7 shadow-2xl dark:border-white/[0.08] dark:bg-[#17181b]">

                        {/* HEADER */}
                        <div className="mb-6 flex items-start justify-between">
                            <div>
                                <h3 className="text-xl font-bold tracking-tight text-black dark:text-white">
                                    Create new class
                                </h3>

                                <p className="mt-1 text-xs leading-5 text-black/40 dark:text-white/40">
                                    Set up a class and assign its mentor.
                                </p>
                            </div>

                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-black/40 hover:bg-black/5 dark:text-white/40 dark:hover:bg-white/5"
                            >
                                ×
                            </button>
                        </div>

                        {/* FORM */}
                        <form className="space-y-4" onSubmit={handleCreateClass}>

                            {/* CLASS NAME */}
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                    Class name
                                </label>

                                <input
                                    type="text"
                                    placeholder="MSc IT - I"
                                    value={className}
                                    onChange={(e) => setClassName(e.target.value)}
                                    className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none transition focus:border-black/30 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/30"
                                />
                            </div>

                            {/* COURSE + SEMESTER */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                        Course
                                    </label>

                                    <select
                                        value={course}
                                        onChange={(e) => setCourse(e.target.value)}
                                        className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
                                    >
                                        <option value="">Select course</option>

                                        {courses.map((course) => (
                                            <option
                                                key={course._id}
                                                value={course._id}
                                            >
                                                {course.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                        Semester
                                    </label>

                                    <select
                                        value={semester}
                                        onChange={(e) => setSemester(e.target.value)}
                                        className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
                                    >
                                        <option value="">Select semester</option>
                                        <option value="1">Semester 1</option>
                                        <option value="2">Semester 2</option>
                                        <option value="3">Semester 3</option>
                                        <option value="4">Semester 4</option>
                                    </select>
                                </div>

                            </div>

                            {/* SECTION + STRENGTH */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                        Section
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="A"
                                        value={section}
                                        onChange={(e) => setSection(e.target.value)}
                                        className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none focus:border-black/30 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/30"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                        Class strength
                                    </label>

                                    <input
                                        type="number"
                                        placeholder="60"
                                        value={strength}
                                        onChange={(e) => setStrength(e.target.value)}
                                        className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none focus:border-black/30 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/30"
                                    />
                                </div>

                            </div>

                            {/* MENTOR */}
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                    Assign mentor
                                </label>

                                <select
                                    value={mentor}
                                    onChange={(e) => setMentor(e.target.value)}
                                    className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
                                >
                                    <option value="">Select mentor</option>
                                    <option value="Dr. Arun Kumar">Dr. Arun Kumar</option>
                                    <option value="Ms. Priya">Ms. Priya</option>
                                    <option value="Mr. Karthik">Mr. Karthik</option>
                                </select>
                            </div>

                            {createError && (
                                <p className="text-xs text-red-500">
                                    {createError}
                                </p>
                            )}
                            {/* Year + Academic Year */}
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                    Year
                                </label>

                                <select
                                    value={year}
                                    onChange={(e) => setYear(e.target.value)}
                                    className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
                                >
                                    <option value="">Select year</option>
                                    <option value="1">1st Year</option>
                                    <option value="2">2nd Year</option>
                                    <option value="3">3rd Year</option>
                                    <option value="4">4th Year</option>
                                </select>
                            </div><div>
                                <label className="mb-1.5 block text-xs font-medium text-black/70 dark:text-white/70">
                                    Academic year
                                </label>

                                <input
                                    type="text"
                                    placeholder="2026-27"
                                    value={academicYear}
                                    onChange={(e) => setAcademicYear(e.target.value)}
                                    className="w-full rounded-xl border border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm outline-none focus:border-black/30 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/30"
                                />
                            </div>
                            {/* ACTIONS */}
                            <div className="flex justify-end gap-2 pt-3">

                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="rounded-xl px-4 py-2.5 text-xs font-medium text-black/50 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/5"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={creating}
                                    className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
                                >
                                    {creating ? "Creating..." : "Create class"}
                                </button>

                            </div>

                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}