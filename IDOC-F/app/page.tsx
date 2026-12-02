"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "./components/ThemeProvider";
import ThemeToggle from "./components/ThemeToggle";
const roles = [
  {
    number: "01",
    role: "STUDENT",
    title: "Learn clearly.",
    description:
      "Follow your semester, subjects and topics through a structured academic workspace.",
  },
  {
    number: "02",
    role: "STAFF",
    title: "Teach better.",
    description:
      "Discover practical ways to teach each topic with activities, examples and suggested time.",
  },
  {
    number: "03",
    role: "HOD",
    title: "Manage smarter.",
    description:
      "Control syllabus, staff assignments, mentors, classes and academic activity.",
  },
];

const steps = [
  {
    number: "01",
    title: "Syllabus",
    text: "Upload or structure your institution's curriculum.",
  },
  {
    number: "02",
    title: "Understand",
    text: "AI analyses topics and identifies their academic structure.",
  },
  {
    number: "03",
    title: "Recommend",
    text: "Generate suitable ways to approach each topic.",
  },
  {
    number: "04",
    title: "Teach",
    text: "Faculty use the recommendations in the classroom.",
  },
];

export default function Home() {
const { theme } = useTheme();

const darkMode = theme === "dark";

  useEffect(() => {
    const savedTheme = localStorage.getItem("Relearn-theme");


  }, []);

  useEffect(() => {
    localStorage.setItem(
      "Relearn-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  return (
    <main
      className={`min-h-screen overflow-x-hidden transition-colors duration-500 ${
        darkMode
          ? "bg-[#0d0e10] text-white"
          : "bg-[#f4f4f2] text-[#111214]"
      }`}
    >

      {/* ===================================================== */}
      {/* NAVBAR */}
      {/* ===================================================== */}

      <nav
        className={`mx-auto flex h-[76px] max-w-[1280px] items-center justify-between px-6 md:px-10 ${
          darkMode ? "text-white" : "text-[#111214]"
        }`}
      >

        <Link href="/" className="flex items-center gap-3">

          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold ${
              darkMode
                ? "bg-white text-black"
                : "bg-[#111214] text-white"
            }`}
          >
            A
          </div>

          <div>
            <p className="text-sm font-bold tracking-[-0.04em]">
              Relearn
            </p>

            <p
              className={`mt-0.5 text-[7px] uppercase tracking-[0.22em] ${
                darkMode ? "text-white/25" : "text-black/30"
              }`}
            >
              Academic Intelligence
            </p>
          </div>

        </Link>


        {/* Desktop navigation */}

        <div className="hidden items-center gap-8 md:flex">

          {[
            ["Platform", "#platform"],
            ["How it works", "#how"],
            ["Roles", "#roles"],
          ].map(([label, href]) => (

            <a
              key={label}
              href={href}
              className={`text-[10px] font-medium transition ${
                darkMode
                  ? "text-white/35 hover:text-white"
                  : "text-black/40 hover:text-black"
              }`}
            >
              {label}
            </a>

          ))}

        </div>


        <div className="flex items-center gap-2">

          {/* Theme button */}

          <ThemeToggle />
         


          {/* Login */}

          <Link
            href="/login"
            className={`rounded-xl px-5 py-3 text-[9px] font-semibold transition hover:-translate-y-0.5 ${
              darkMode
                ? "bg-white text-black"
                : "bg-[#111214] text-white"
            }`}
          >
            Sign in →
          </Link>

        </div>

      </nav>


      {/* ===================================================== */}
      {/* HERO */}
      {/* ===================================================== */}

      <section
        className={`relative mx-auto max-w-[1280px] px-6 pb-20 pt-20 transition-colors duration-500 md:px-10 md:pb-28 md:pt-28 ${
          darkMode ? "bg-[#0d0e10]" : ""
        }`}
      >

        {/* background grid */}

        <div
          className="pointer-events-none absolute inset-x-6 top-10 h-[620px] opacity-40 md:inset-x-10"
          style={{
            backgroundImage: darkMode
              ? "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)"
              : "linear-gradient(to right, rgba(0,0,0,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.035) 1px, transparent 1px)",
            backgroundSize: "70px 70px",
            maskImage:
              "linear-gradient(to bottom, black, transparent 90%)",
          }}
        />


        <div className="relative grid items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">

          {/* LEFT */}

          <div>

            <div
              className={`mb-7 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 ${
                darkMode
                  ? "border-white/[0.08] bg-white/[0.04]"
                  : "border-black/[0.07] bg-white"
              }`}
            >

              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              <span
                className={`text-[8px] font-semibold uppercase tracking-[0.18em] ${
                  darkMode ? "text-white/40" : "text-black/45"
                }`}
              >
                Academic intelligence platform
              </span>

            </div>


            <h1 className="max-w-[760px] text-[clamp(3.5rem,7.5vw,7rem)] font-bold leading-[0.86] tracking-[-0.08em]">

              Better teaching

              <br />

              <span
                className={
                  darkMode ? "text-white/20" : "text-black/20"
                }
              >
                starts with
              </span>

              <br />

              better direction.

            </h1>


            <div className="mt-10 flex flex-col gap-7 sm:flex-row sm:items-end">

              <p
                className={`max-w-[470px] text-sm leading-7 ${
                  darkMode ? "text-white/35" : "text-black/40"
                }`}
              >
                Relearn connects syllabus, academic management,
                teaching methodology and student learning into one
                intelligent environment.
              </p>


              <Link
                href="/login"
                className={`group flex w-fit shrink-0 items-center gap-4 rounded-xl px-5 py-3.5 text-[10px] font-semibold transition hover:-translate-y-0.5 ${
                  darkMode
                    ? "bg-white text-black"
                    : "bg-[#111214] text-white"
                }`}
              >
                Enter workspace

                <span className="transition group-hover:translate-x-1">
                  →
                </span>
              </Link>

            </div>

          </div>


          {/* ================================================= */}
          {/* AI VISUAL */}
          {/* ================================================= */}

          <div className="relative mx-auto w-full max-w-[500px] lg:ml-auto">

            <div
              className={`absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                darkMode
                  ? "border-white/[0.05]"
                  : "border-black/[0.05]"
              }`}
            />

            <div
              className={`absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                darkMode
                  ? "border-white/[0.05]"
                  : "border-black/[0.05]"
              }`}
            />


            {/* Main AI card */}

            <div
              className={`relative rounded-[30px] border p-5 shadow-[0_30px_80px_rgba(0,0,0,0.08)] transition-colors duration-500 md:p-6 ${
                darkMode
                  ? "border-white/[0.08] bg-[#17181b]"
                  : "border-black/[0.07] bg-white"
              }`}
            >

              <div
                className={`flex items-center justify-between border-b pb-5 ${
                  darkMode
                    ? "border-white/[0.07]"
                    : "border-black/[0.06]"
                }`}
              >

                <div>

                  <p
                    className={`text-[8px] uppercase tracking-[0.2em] ${
                      darkMode ? "text-white/25" : "text-black/25"
                    }`}
                  >
                    Academic intelligence
                  </p>

                  <p className="mt-2 text-xs font-bold">
                    Topic analysis
                  </p>

                </div>

                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs ${
                    darkMode
                      ? "bg-white text-black"
                      : "bg-[#111214] text-white"
                  }`}
                >
                  ✦
                </div>

              </div>


              {/* Topic */}

              <div
                className={`mt-5 rounded-2xl p-5 ${
                  darkMode
                    ? "bg-white/[0.045]"
                    : "bg-[#f5f5f3]"
                }`}
              >

                <p
                  className={`text-[8px] uppercase tracking-[0.16em] ${
                    darkMode ? "text-white/25" : "text-black/25"
                  }`}
                >
                  Current topic
                </p>

                <p className="mt-2 text-lg font-bold tracking-[-0.04em]">
                  Binary Search Trees
                </p>

                <div className="mt-4 flex gap-2">

                  <span
                    className={`rounded-lg px-2.5 py-1.5 text-[8px] ${
                      darkMode
                        ? "bg-white/[0.07] text-white/40"
                        : "bg-white text-black/40"
                    }`}
                  >
                    Data Structures
                  </span>

                  <span
                    className={`rounded-lg px-2.5 py-1.5 text-[8px] ${
                      darkMode
                        ? "bg-white/[0.07] text-white/40"
                        : "bg-white text-black/40"
                    }`}
                  >
                    Unit III
                  </span>

                </div>

              </div>


              {/* AI result */}

              <div
                className={`mt-3 rounded-2xl p-5 ${
                  darkMode
                    ? "bg-white"
                    : "bg-[#111214]"
                }`}
              >

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2">

                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                    <span
                      className={`text-[8px] uppercase tracking-[0.16em] ${
                        darkMode
                          ? "text-black/35"
                          : "text-white/40"
                      }`}
                    >
                      Suggested approach
                    </span>

                  </div>

                  <span
                    className={`text-[8px] ${
                      darkMode
                        ? "text-black/20"
                        : "text-white/20"
                    }`}
                  >
                    94% match
                  </span>

                </div>


                <p
                  className={`mt-5 text-sm font-semibold ${
                    darkMode ? "text-black" : "text-white"
                  }`}
                >
                  Demonstration + guided practice
                </p>


                <div className="mt-4 space-y-2">

                  {[
                    ["Concept", "10 min"],
                    ["Visual demonstration", "15 min"],
                    ["Guided activity", "20 min"],
                  ].map(([label, time]) => (

                    <div
                      key={label}
                      className={`flex items-center justify-between border-b py-2.5 ${
                        darkMode
                          ? "border-black/[0.07]"
                          : "border-white/[0.07]"
                      }`}
                    >

                      <span
                        className={`text-[9px] ${
                          darkMode
                            ? "text-black/40"
                            : "text-white/40"
                        }`}
                      >
                        {label}
                      </span>

                      <span
                        className={`text-[9px] font-semibold ${
                          darkMode
                            ? "text-black/70"
                            : "text-white/70"
                        }`}
                      >
                        {time}
                      </span>

                    </div>

                  ))}

                </div>

              </div>


              <div className="mt-4 flex items-center justify-between">

                <p
                  className={`text-[8px] ${
                    darkMode ? "text-white/20" : "text-black/25"
                  }`}
                >
                  AI recommendation · Faculty review required
                </p>

                <span
                  className={
                    darkMode ? "text-white/20" : "text-black/20"
                  }
                >
                  ↗
                </span>

              </div>

            </div>


            {/* Floating syllabus card */}

            <div
              className={`absolute -left-5 top-16 hidden w-[150px] rounded-2xl border p-4 shadow-xl sm:block ${
                darkMode
                  ? "border-white/[0.08] bg-[#17181b] shadow-black/30"
                  : "border-black/[0.07] bg-white shadow-black/[0.06]"
              }`}
            >

              <p
                className={`text-[7px] uppercase tracking-[0.15em] ${
                  darkMode ? "text-white/25" : "text-black/25"
                }`}
              >
                Syllabus
              </p>

              <div className="mt-3 space-y-2">

                {[100, 80, 90].map((width) => (

                  <div
                    key={width}
                    className={`h-1.5 rounded-full ${
                      darkMode
                        ? "bg-white/[0.07]"
                        : "bg-black/[0.06]"
                    }`}
                    style={{ width: `${width}%` }}
                  />

                ))}

              </div>

              <p className="mt-4 text-[8px] font-semibold">
                05 Units detected
              </p>

            </div>


            {/* Floating student card */}

            <div
              className={`absolute -bottom-5 -right-3 hidden w-[165px] rounded-2xl border p-4 shadow-xl sm:block ${
                darkMode
                  ? "border-white/[0.08] bg-[#17181b] shadow-black/30"
                  : "border-black/[0.07] bg-white shadow-black/[0.06]"
              }`}
            >

              <div className="flex items-center justify-between">

                <p
                  className={`text-[7px] uppercase tracking-[0.15em] ${
                    darkMode ? "text-white/25" : "text-black/25"
                  }`}
                >
                  Student view
                </p>

                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              </div>

              <p className="mt-3 text-xs font-bold">
                Semester 1
              </p>

              <p
                className={`mt-1 text-[8px] ${
                  darkMode ? "text-white/30" : "text-black/35"
                }`}
              >
                6 subjects · 42 topics
              </p>

            </div>

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* STAT STRIP */}
      {/* ===================================================== */}

      <section
        className={`border-y transition-colors duration-500 ${
          darkMode
            ? "border-white/[0.06] bg-[#131416]"
            : "border-black/[0.06] bg-white"
        }`}
      >

        <div className="mx-auto grid max-w-[1280px] divide-y divide-black/[0.06] px-6 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-10">

          {[
            ["01", "Syllabus", "Structured academic content"],
            ["02", "Teaching", "Topic-level methodology"],
            ["03", "Learning", "Clear student resources"],
          ].map(([number, title, text]) => (

            <div
              key={number}
              className={`flex items-center gap-5 py-6 md:px-8 md:py-8 ${
                darkMode
                  ? "border-white/[0.06]"
                  : "border-black/[0.06]"
              }`}
            >

              <span
                className={`text-[9px] font-bold ${
                  darkMode ? "text-white/20" : "text-black/20"
                }`}
              >
                {number}
              </span>

              <div>

                <p className="text-xs font-bold">
                  {title}
                </p>

                <p
                  className={`mt-1 text-[9px] ${
                    darkMode ? "text-white/25" : "text-black/30"
                  }`}
                >
                  {text}
                </p>

              </div>

            </div>

          ))}

        </div>

      </section>


      {/* ===================================================== */}
      {/* PLATFORM */}
      {/* ===================================================== */}

      <section
        id="platform"
        className={`transition-colors duration-500 ${
          darkMode ? "bg-[#0d0e10]" : "bg-white"
        }`}
      >

        <div className="mx-auto max-w-[1280px] px-6 py-24 md:px-10 md:py-32">

          <div className="grid gap-16 lg:grid-cols-[0.7fr_1.3fr]">

            <div>

              <p
                className={`text-[8px] font-bold uppercase tracking-[0.2em] ${
                  darkMode ? "text-white/25" : "text-black/25"
                }`}
              >
                The platform
              </p>

              <h2 className="mt-5 max-w-md text-4xl font-bold leading-[0.94] tracking-[-0.065em] md:text-5xl">
                The syllabus is
                <br />
                only the beginning.
              </h2>

              <p
                className={`mt-6 max-w-sm text-sm leading-7 ${
                  darkMode ? "text-white/30" : "text-black/35"
                }`}
              >
                Academic content shouldn't stop at a list of units
                and topics. Relearn turns that structure into a
                connected academic experience.
              </p>

            </div>


            <div className="grid gap-3 md:grid-cols-3">

              {[
                {
                  title: "Structure",
                  text: "Keep courses, semesters, subjects and topics organized.",
                  icon: "01",
                },
                {
                  title: "Understand",
                  text: "Use AI to analyse what each topic actually requires.",
                  icon: "02",
                },
                {
                  title: "Improve",
                  text: "Give faculty practical ways to approach the classroom.",
                  icon: "03",
                },
              ].map((item) => (

                <div
                  key={item.icon}
                  className={`group rounded-[24px] border p-6 transition hover:-translate-y-1 ${
                    darkMode
                      ? "border-white/[0.07] bg-[#151619] hover:bg-[#191a1d]"
                      : "border-black/[0.07] bg-[#f7f7f5] hover:bg-white"
                  }`}
                >

                  <div className="flex items-center justify-between">

                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-[8px] font-bold ${
                        darkMode
                          ? "bg-white/[0.07] text-white/30"
                          : "bg-white text-black/30"
                      }`}
                    >
                      {item.icon}
                    </span>

                    <span
                      className={`transition group-hover:translate-x-1 ${
                        darkMode ? "text-white/15" : "text-black/15"
                      }`}
                    >
                      ↗
                    </span>

                  </div>

                  <h3 className="mt-16 text-sm font-bold">
                    {item.title}
                  </h3>

                  <p
                    className={`mt-3 text-[10px] leading-5 ${
                      darkMode ? "text-white/30" : "text-black/35"
                    }`}
                  >
                    {item.text}
                  </p>

                </div>

              ))}

            </div>

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* ROLES */}
      {/* ===================================================== */}

      <section
        id="roles"
        className={`transition-colors duration-500 ${
          darkMode ? "bg-[#131416]" : "bg-[#f4f4f2]"
        }`}
      >

        <div className="mx-auto max-w-[1280px] px-6 py-24 md:px-10 md:py-32">

          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">

            <div>

              <p
                className={`text-[8px] font-bold uppercase tracking-[0.2em] ${
                  darkMode ? "text-white/25" : "text-black/25"
                }`}
              >
                One system
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-[0.94] tracking-[-0.065em] md:text-6xl">
                Built around
                <br />
                people, not software.
              </h2>

            </div>

            <p
              className={`max-w-sm text-sm leading-6 ${
                darkMode ? "text-white/30" : "text-black/35"
              }`}
            >
              Each role gets the tools they actually need while
              staying connected to the institution's academic
              structure.
            </p>

          </div>


          <div className="mt-14 grid gap-3 md:grid-cols-3">

            {roles.map((role) => (

              <div
                key={role.number}
                className={`group relative min-h-[330px] overflow-hidden rounded-[26px] border p-6 transition hover:-translate-y-1 ${
                  darkMode
                    ? "border-white/[0.07] bg-[#191a1d]"
                    : "border-black/[0.07] bg-white"
                }`}
              >

                <span
                  className={`pointer-events-none absolute -right-2 -top-10 text-[180px] font-bold leading-none tracking-[-0.12em] ${
                    darkMode ? "text-white/[0.025]" : "text-black/[0.025]"
                  }`}
                >
                  {role.number}
                </span>


                <div className="relative flex h-full flex-col">

                  <div className="flex items-center justify-between">

                    <span
                      className={`text-[8px] font-bold tracking-[0.2em] ${
                        darkMode ? "text-white/30" : "text-black/30"
                      }`}
                    >
                      {role.role}
                    </span>

                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border text-[10px] transition group-hover:translate-x-1 ${
                        darkMode
                          ? "border-white/[0.08]"
                          : "border-black/[0.07]"
                      }`}
                    >
                      →
                    </span>

                  </div>


                  <div className="mt-auto">

                    <div
                      className={`mb-5 h-2 w-2 rounded-full ${
                        darkMode ? "bg-white" : "bg-black"
                      }`}
                    />

                    <h3 className="text-2xl font-bold tracking-[-0.05em]">
                      {role.title}
                    </h3>

                    <p
                      className={`mt-3 max-w-xs text-[10px] leading-5 ${
                        darkMode ? "text-white/30" : "text-black/35"
                      }`}
                    >
                      {role.description}
                    </p>

                  </div>

                </div>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* HOW IT WORKS */}
      {/* ===================================================== */}

      <section
        id="how"
        className={`transition-colors duration-500 ${
          darkMode ? "bg-[#0d0e10]" : "bg-white"
        }`}
      >

        <div className="mx-auto max-w-[1280px] px-6 py-24 md:px-10 md:py-32">

          <div className="grid gap-14 lg:grid-cols-[0.65fr_1.35fr]">

            <div>

              <p
                className={`text-[8px] font-bold uppercase tracking-[0.2em] ${
                  darkMode ? "text-white/25" : "text-black/25"
                }`}
              >
                How it works
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-[0.94] tracking-[-0.065em] md:text-5xl">
                From syllabus
                <br />
                to classroom.
              </h2>

            </div>


            <div
              className={`divide-y border-y ${
                darkMode
                  ? "divide-white/[0.07] border-white/[0.07]"
                  : "divide-black/[0.07] border-black/[0.07]"
              }`}
            >

              {steps.map((step) => (

                <div
                  key={step.number}
                  className="group grid gap-5 py-7 sm:grid-cols-[55px_180px_1fr] sm:items-center"
                >

                  <span
                    className={`text-[9px] font-bold ${
                      darkMode ? "text-white/20" : "text-black/20"
                    }`}
                  >
                    {step.number}
                  </span>

                  <h3 className="text-sm font-bold">
                    {step.title}
                  </h3>

                  <p
                    className={`max-w-md text-[10px] leading-5 ${
                      darkMode ? "text-white/30" : "text-black/35"
                    }`}
                  >
                    {step.text}
                  </p>

                </div>

              ))}

            </div>

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* AI FEATURE */}
      {/* ===================================================== */}

      <section
        className={`transition-colors duration-500 ${
          darkMode ? "bg-[#131416]" : "bg-[#f4f4f2]"
        }`}
      >

        <div className="mx-auto max-w-[1280px] px-6 py-24 md:px-10 md:py-32">

          <div
            className={`relative overflow-hidden rounded-[30px] p-7 md:p-12 ${
              darkMode
                ? "bg-[#1b1c20]"
                : "bg-[#111214]"
            }`}
          >

            <div
              className={`pointer-events-none absolute -right-32 -top-32 h-[400px] w-[400px] rounded-full border ${
                darkMode
                  ? "border-white/[0.06]"
                  : "border-white/[0.05]"
              }`}
            />

            <div className="relative grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">

              {/* Text */}

              <div>

                <div className="flex items-center gap-2">

                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-black">
                    ✦
                  </span>

                  <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30">
                    AI teaching intelligence
                  </span>

                </div>


                <h2 className="mt-7 text-4xl font-bold leading-[0.92] tracking-[-0.06em] text-white md:text-5xl">

                  Don't just know
                  <br />

                  <span className="text-white/25">
                    what to teach.
                  </span>

                  <br />

                  Know how.

                </h2>


                <p className="mt-7 max-w-md text-sm leading-7 text-white/35">
                  Faculty can select any topic and receive a practical
                  teaching direction: approach, activity, examples,
                  approximate duration and more.
                </p>


                <Link
                  href="/login"
                  className="mt-8 inline-flex items-center gap-4 rounded-xl bg-white px-5 py-3.5 text-[10px] font-bold text-black transition hover:-translate-y-0.5"
                >
                  Explore the workspace
                  <span>→</span>
                </Link>

              </div>


              {/* AI preview */}

              <div className="rounded-[25px] border border-white/[0.08] bg-white/[0.035] p-5 backdrop-blur-xl">

                <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">

                  <div>

                    <p className="text-[7px] uppercase tracking-[0.18em] text-white/25">
                      Teaching recommendation
                    </p>

                    <p className="mt-2 text-xs font-semibold text-white">
                      Binary Search Trees
                    </p>

                  </div>

                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[7px] text-emerald-300">
                    Analysed
                  </span>

                </div>


                <div className="mt-5 grid gap-2 sm:grid-cols-3">

                  {[
                    ["01", "Concept", "10 min"],
                    ["02", "Demo", "15 min"],
                    ["03", "Activity", "20 min"],
                  ].map(([number, title, time]) => (

                    <div
                      key={number}
                      className="rounded-xl bg-white/[0.045] p-4"
                    >

                      <span className="text-[7px] text-white/20">
                        {number}
                      </span>

                      <p className="mt-8 text-[10px] font-semibold text-white">
                        {title}
                      </p>

                      <p className="mt-1 text-[8px] text-white/30">
                        {time}
                      </p>

                    </div>

                  ))}

                </div>


                <div className="mt-3 rounded-xl bg-white p-4 text-black">

                  <div className="flex items-center justify-between">

                    <p className="text-[7px] font-bold uppercase tracking-[0.15em] text-black/30">
                      Recommended method
                    </p>

                    <span className="text-[8px]">
                      ✦
                    </span>

                  </div>

                  <p className="mt-3 text-xs font-bold">
                    Demonstration + guided practice
                  </p>

                  <p className="mt-2 text-[9px] leading-5 text-black/35">
                    Start with a visual example, demonstrate the
                    concept step-by-step, then let students solve
                    a guided problem.
                  </p>

                </div>


                <div className="mt-4 flex items-center gap-2">

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                  <p className="text-[8px] text-white/25">
                    AI generated · Faculty review recommended
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* CTA */}
      {/* ===================================================== */}

      <section
        className={`transition-colors duration-500 ${
          darkMode ? "bg-black" : "bg-[#111214]"
        }`}
      >

        <div className="mx-auto max-w-[1280px] px-6 py-24 md:px-10 md:py-32">

          <div className="flex flex-col justify-between gap-12 md:flex-row md:items-end">

            <div>

              <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/25">
                Academic workspace
              </p>

              <h2 className="mt-5 max-w-3xl text-5xl font-bold leading-[0.88] tracking-[-0.075em] text-white md:text-7xl">

                One platform.
                <br />

                Every academic role.

              </h2>

            </div>


            <Link
              href="/login"
              className="group flex w-fit items-center gap-5 rounded-xl bg-white px-6 py-4 text-[10px] font-bold text-black transition hover:-translate-y-1"
            >

              Get started

              <span className="transition group-hover:translate-x-1">
                →
              </span>

            </Link>

          </div>


          <div className="mt-20 grid gap-2 border-t border-white/[0.08] pt-8 sm:grid-cols-3">

            {["Students", "Faculty", "HOD / Admin"].map((role) => (

              <div
                key={role}
                className="flex items-center justify-between rounded-xl border border-white/[0.07] px-4 py-4"
              >

                <span className="text-[10px] font-medium text-white/50">
                  {role}
                </span>

                <span className="text-white/20">
                  →
                </span>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* ===================================================== */}
      {/* FOOTER */}
      {/* ===================================================== */}

      <footer
        className={`px-6 pb-8 md:px-10 ${
          darkMode ? "bg-black" : "bg-[#111214]"
        }`}
      >

        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-5 border-t border-white/[0.07] pt-7 sm:flex-row">

          <p className="text-[8px] uppercase tracking-[0.18em] text-white/20">
            Relearn · Academic Intelligence Platform
          </p>

          <p className="text-[8px] text-white/15">
            Better teaching starts with better direction.
          </p>

        </div>

      </footer>

    </main>
  );
}