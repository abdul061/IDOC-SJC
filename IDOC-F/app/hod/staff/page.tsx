"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getStaff,
  createStaff,
  Staff,
} from "@/services/hod/staff.service";


export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);

  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    role: "Assistant Professor",
  });

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  const [manageAction, setManageAction] = useState<"subject" | "mentor" | null>(null);

  const [selectedValue, setSelectedValue] = useState("");

  const filteredStaff = useMemo(() => {
    return staff.filter((person) => {
      const matchesSearch =
        person.name.toLowerCase().includes(search.toLowerCase()) ||
        person.email.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "All" ||
        (filter === "Active" && person.isActive) ||
        (filter === "Inactive" && !person.isActive);

      return matchesSearch && matchesFilter;
    });
  }, [staff, search, filter]);
  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getStaff();

      setStaff(data);
    } catch (error) {
      console.error("Failed to load staff:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to load staff"
      );
    } finally {
      setLoading(false);
    }
  };


  const addStaff = async () => {
    if (!newStaff.name.trim()) {
      setError("Staff name is required.");
      return;
    }

    if (!newStaff.email.trim()) {
      setError("Staff email is required.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      await createStaff({
        name: newStaff.name.trim(),
        email: newStaff.email.trim(),
        role: newStaff.role,
      });

      setNewStaff({
        name: "",
        email: "",
        role: "Assistant Professor",
      });

      setShowModal(false);

      await loadStaff();

      setSuccess("Staff account created successfully.");

      setTimeout(() => {
        setSuccess(null);
      }, 4000);

    } catch (error) {
      console.error("Failed to create staff:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to create staff"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = (id: string) => {
    setStaff((previous) =>
      previous.map((person) =>
        person._id === id
          ? {
            ...person,
            status:
              person.isActive
                ? "Active"
                : "Inactive",
          }
          : person,
      ),
    );
  };

  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">
      {error && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">
            ✓
          </span>

          <span className="text-xs font-semibold text-emerald-700">
            {success}
          </span>
        </div>
      )}
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

        <div>
          <p className="text-[10px] uppercase tracking-[0.15em] text-black/30">
            Academic management
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Staff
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

        {/* HEADER */}
        <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              Faculty directory

            </div>

            <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">
              Staff management
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/40">
              Manage teaching staff, access, workload, subjects and
              mentoring responsibilities.
            </p>

          </div>

          <button
            onClick={() => setShowModal(true)}
            className="rounded-xl bg-black px-5 py-3 text-xs font-semibold text-white transition hover:-translate-y-0.5"
          >
            + Add staff
          </button>

        </section>

        {/* STATS */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            [
              [staff.length.toString(), " Total staff"],
              [
                staff.filter((x) => x.isActive).length.toString(),
                " Active staff",
              ],
              [
                staff.filter((x) => !x.isActive).length.toString(),
                " Inactive staff",
              ],
            ],
          ].map(([value, label]) => (

            <div
              key={[  value, label].join("-")}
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

        {/* SEARCH / FILTER */}
        <section className="mt-8 flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 md:flex-row">

          <div className="relative flex-1">

            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-black/25">
              ⌕
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search staff..."
              className="h-11 w-full rounded-xl bg-[#f6f6f7] pl-10 pr-4 text-xs outline-none placeholder:text-black/25 focus:ring-2 focus:ring-black/5"
            />

          </div>

          <div className="flex rounded-xl bg-[#f6f6f7] p-1">

            {["All", "Active", "Inactive"].map((item) => (

              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-5 py-2.5 text-[10px] font-semibold transition ${filter === item
                  ? "bg-white text-black shadow-sm"
                  : "text-black/35"
                  }`}
              >
                {item}
              </button>

            ))}

          </div>

        </section>

        {/* STAFF LIST */}
        <section className="mt-6 w-full min-w-0 rounded-[28px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#17181b] md:p-7">

          {/* HEADER */}
          <div className="flex min-w-0 items-center justify-between gap-4">

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                Faculty
              </p>

              <h2 className="mt-2 text-xl font-semibold text-black dark:text-white">
                Teaching staff
              </h2>
            </div>

            <span className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-semibold text-black/40 dark:bg-white/[0.06] dark:text-white/40">
              {filteredStaff.length} members
            </span>

          </div>

          {/* STAFF LIST */}
          <div className="mt-7 min-w-0 space-y-3">

            {filteredStaff.map((person) => (

              <div
                key={person._id}
                className="
          w-full min-w-0
          rounded-2xl
          border border-black/[0.05]
          p-4
          transition
          hover:border-black/[0.12]
          hover:shadow-sm

          dark:border-white/[0.06]
          dark:hover:border-white/[0.12]

          md:p-5
        "
              >

                <div className="flex min-w-0 flex-col gap-5">

                  {/* TOP ROW */}
                  <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">

                    {/* PERSON */}
                    <div className="flex min-w-0 flex-1 items-center gap-4">

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
                        {person.name
                          .split(" ")
                          .map((word) => word[0])
                          .join("")
                          .slice(0, 2)}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-black dark:text-white">
                          {person.name}
                        </h3>

                        <p className="mt-1 truncate text-[10px] text-black/30 dark:text-white/30">
                          {person.email}
                        </p>

                        <p className="mt-1 truncate text-[10px] text-black/30 dark:text-white/30">
                          {person.role}
                        </p>
                      </div>

                    </div>

                    {/* STATUS */}
                    <div className="shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${person.isActive
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                          : "bg-black/[0.05] text-black/35 dark:bg-white/[0.06] dark:text-white/35"
                          }`}
                      >
                        {person.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                  </div>

                  {/* DETAILS */}
                  <div className="grid min-w-0 grid-cols-2 gap-4 border-t border-black/[0.05] pt-4 dark:border-white/[0.06] sm:grid-cols-2">

                    {/* EMAIL */}
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Email
                      </p>

                      <p className="mt-1 truncate text-xs font-semibold text-black dark:text-white">
                        {person.email}
                      </p>
                    </div>

                    {/* ROLE */}
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Designation
                      </p>

                      <p className="mt-1 truncate text-xs font-semibold text-black dark:text-white">
                        {person.role}
                      </p>
                    </div>

                  </div>

                  {/* ACTIONS */}
                  <div className="flex flex-wrap gap-2 border-t border-black/[0.05] pt-4 dark:border-white/[0.06]">

                    <button
                      onClick={() => setSelectedStaff(person)}
                      className="
                rounded-xl
                bg-black/[0.04]
                px-3 py-2
                text-[10px] font-semibold
                transition
                hover:bg-black
                hover:text-white

                dark:bg-white/[0.06]
                dark:text-white
                dark:hover:bg-white
                dark:hover:text-black
            "
                    >
                      Manage
                    </button>


                  </div>

                </div>

              </div>

            ))}

          </div>

        </section>

        {/* WORKLOAD INSIGHT */}
        {/* <section className="mt-6 grid gap-6 md:grid-cols-2">

          <div className="rounded-[28px] bg-[#111216] p-7 text-white">

            <p className="text-[10px] uppercase tracking-[0.15em] text-white/30">
              Faculty workload
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              Balanced allocation
            </h2>

            <div className="mt-8">

              <div className="flex items-end justify-between">

                <span className="text-4xl font-bold tracking-[-0.05em]">
                  72%
                </span>

                <span className="text-[10px] text-white/30">
                  department average
                </span>

              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">

                <div className="h-full w-[72%] rounded-full bg-white" />

              </div>

              <p className="mt-5 text-xs leading-5 text-white/35">
                Most staff members have a manageable workload.
                Review high-load staff before making new assignments.
              </p>

            </div>

          </div>

          <div className="rounded-[28px] border border-orange-500/10 bg-orange-50 p-7">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              !
            </div>

            <h2 className="mt-5 text-xl font-bold text-orange-950">
              Allocation attention
            </h2>

            <p className="mt-2 text-xs leading-5 text-orange-950/45">
              Some staff members have either high workload or no
              subject allocation.
            </p>

            <div className="mt-6 space-y-2">

              <div className="flex items-center justify-between rounded-xl bg-white/60 p-3">

                <span className="text-xs font-semibold text-orange-950">
                  Prof. Kumar
                </span>

                <span className="text-[10px] font-semibold text-orange-600">
                  High workload
                </span>

              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/60 p-3">

                <span className="text-xs font-semibold text-orange-950">
                  Prof. Raj
                </span>

                <span className="text-[10px] font-semibold text-orange-600">
                  No subjects
                </span>

              </div>

            </div>

          </div>

        </section> */}

      </div>

      {/* ADD STAFF MODAL */}
      {showModal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-2xl">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                  Faculty directory
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  Add staff member
                </h2>

                <p className="mt-1 text-xs text-black/35">
                  Create a staff profile for the academic system.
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
                  Full name
                </label>

                <input
                  value={newStaff.name}
                  onChange={(event) =>
                    setNewStaff({
                      ...newStaff,
                      name: event.target.value,
                    })
                  }
                  placeholder="e.g. Dr. Anand"
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] px-4 text-xs outline-none focus:border-black"
                />

              </div>

              <div>

                <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                  College email
                </label>

                <input
                  type="email"
                  value={newStaff.email}
                  onChange={(event) =>
                    setNewStaff({
                      ...newStaff,
                      email: event.target.value,
                    })
                  }
                  placeholder="staff@college.edu"
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] px-4 text-xs outline-none focus:border-black"
                />

              </div>

              <div>

                <label className="text-[10px] font-semibold uppercase tracking-wider text-black/35">
                  Designation
                </label>

                <select
                  value={newStaff.role}
                  onChange={(event) =>
                    setNewStaff({
                      ...newStaff,
                      role: event.target.value,
                    })
                  }
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-xs outline-none focus:border-black"
                >

                  <option>Assistant Professor</option>
                  <option>Associate Professor</option>
                  <option>Professor</option>
                  <option>Guest Faculty</option>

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
                onClick={addStaff}
                className="flex-1 rounded-xl bg-black py-3 text-xs font-semibold text-white"
              >
                Add staff
              </button>

            </div>

          </div>

        </div>

      )}
      {selectedStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-md"
          onClick={() => setSelectedStaff(null)}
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
            {/* HEADER */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">

                <div
                  className="
              flex h-11 w-11
              items-center justify-center
              rounded-2xl
              bg-black
              text-xs font-bold text-white

              dark:bg-white
              dark:text-black
            "
                >
                  {selectedStaff.name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")
                    .slice(0, 2)}
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-black dark:text-white">
                    {selectedStaff.name}
                  </h2>

                  <p className="mt-1 text-[10px] text-black/35 dark:text-white/35">
                    {selectedStaff.role}
                  </p>
                </div>

              </div>

              <button
                onClick={() => setSelectedStaff(null)}
                className="
            flex h-8 w-8
            items-center justify-center
            rounded-xl
            text-black/40
            hover:bg-black/[0.05]

            dark:text-white/40
            dark:hover:bg-white/[0.05]
          "
              >
                ×
              </button>
            </div>

            {/* STAFF INFO */}
            {/* STAFF INFO */}

            <div className="mt-6 space-y-3">

              {/* EMAIL */}
              <div className="rounded-2xl border border-black/[0.05] bg-black/[0.02] p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                <p className="text-[9px] uppercase tracking-wider text-black/30 dark:text-white/30">
                  Email
                </p>

                <p className="mt-1 text-xs font-medium text-black dark:text-white">
                  {selectedStaff.email}
                </p>
              </div>

              {/* ROLE */}
              <div className="rounded-2xl border border-black/[0.05] bg-black/[0.02] p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                <p className="text-[9px] uppercase tracking-wider text-black/30 dark:text-white/30">
                  Designation
                </p>

                <p className="mt-1 text-xs font-medium text-black dark:text-white">
                  {selectedStaff.role}
                </p>
              </div>

              {/* STATUS */}
              <div className="rounded-2xl border border-black/[0.05] bg-black/[0.02] p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                <p className="text-[9px] uppercase tracking-wider text-black/30 dark:text-white/30">
                  Account status
                </p>

                <p className="mt-1 text-xs font-semibold text-black dark:text-white">
                  {selectedStaff.isActive ? "Active" : "Inactive"}
                </p>
              </div>

            </div>

            {/* FOOTER */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedStaff(null)}
                className="
            rounded-xl
            bg-black
            px-4 py-2.5
            text-[10px] font-semibold text-white

            dark:bg-white
            dark:text-black
          "
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}
    </main>
  );
}