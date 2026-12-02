"use client";

import { useState } from "react";

type SavedTopic = {
  id: string;
  subjectCode: string;
  subject: string;
  topic: string;
  description: string;
  savedAt: string;
};

const initialSavedTopics: SavedTopic[] = [
  {
    id: "1",
    subjectCode: "BCA501",
    subject: "Web Technology",
    topic: "React Hooks",
    description:
      "useState, useEffect, useContext and custom hooks.",
    savedAt: "Today",
  },
  {
    id: "2",
    subjectCode: "BCA503",
    subject: "Database Management System",
    topic: "Normalization",
    description:
      "1NF, 2NF, 3NF, BCNF and functional dependencies.",
    savedAt: "Yesterday",
  },
  {
    id: "3",
    subjectCode: "BCA502",
    subject: "Python Programming",
    topic: "Object Oriented Programming",
    description:
      "Classes, objects, inheritance and polymorphism.",
    savedAt: "Aug 5, 2026",
  },
];

export default function SavedTopicsPage() {
  const [savedTopics, setSavedTopics] =
    useState(initialSavedTopics);

  const [search, setSearch] = useState("");

  const filteredTopics = savedTopics.filter((topic) => {
    const value = search.toLowerCase();

    return (
      topic.topic.toLowerCase().includes(value) ||
      topic.subject.toLowerCase().includes(value) ||
      topic.subjectCode.toLowerCase().includes(value)
    );
  });

  const removeTopic = (id: string) => {
    setSavedTopics((current) =>
      current.filter((topic) => topic.id !== id)
    );
  };

  return (
    <main
      className="
        min-h-screen
        bg-[#f7f7f5]
        text-[#151515]
        dark:bg-[#0c0d0f]
        dark:text-white
      "
    >
      {/* HEADER */}

      <header
        className="
          sticky top-0 z-30
          flex h-[72px]
          items-center justify-between
          border-b border-black/[0.07]
          bg-[#f7f7f5]/90
          px-5
          backdrop-blur-xl
          dark:border-white/[0.07]
          dark:bg-[#0c0d0f]/90
          md:px-10
        "
      >
        <div>
          <p
            className="
              text-[9px]
              font-semibold
              uppercase
              tracking-[0.2em]
              text-black/30
              dark:text-white/30
            "
          >
            Personal workspace
          </p>

          <h1 className="mt-1 text-sm font-semibold">
            Saved Topics
          </h1>
        </div>

        <div
          className="
            flex h-9 w-9
            items-center justify-center
            rounded-full
            bg-black
            text-xs font-bold
            text-white
            dark:bg-white
            dark:text-black
          "
        >
          S
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-5 py-8 md:px-10">

        {/* HERO */}

        <section
          className="
            rounded-[30px]
            bg-[#171717]
            p-7
            text-white
            md:p-9
            dark:bg-[#18191c]
          "
        >
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">

            <div>

              <div
                className="
                  mb-4
                  inline-flex
                  items-center
                  gap-2
                  rounded-full
                  border border-white/10
                  bg-white/[0.06]
                  px-3 py-1.5
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.16em]
                  text-white/55
                "
              >
                <span className="text-sm">
                  ♡
                </span>

                Personal collection
              </div>

              <h2
                className="
                  text-3xl
                  font-bold
                  tracking-[-0.05em]
                  md:text-5xl
                "
              >
                Topics worth revisiting.
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-white/40">
                Keep important topics close so you can
                quickly return to them while studying.
              </p>

            </div>

            <div className="shrink-0">

              <p className="text-3xl font-bold">
                {savedTopics.length}
              </p>

              <p className="text-[9px] uppercase tracking-wider text-white/30">
                Saved topics
              </p>

            </div>

          </div>
        </section>

        {/* SEARCH */}

        <div className="relative mt-5">

          <span
            className="
              pointer-events-none
              absolute left-4 top-1/2
              -translate-y-1/2
              text-sm
              text-black/30
              dark:text-white/30
            "
          >
            ⌕
          </span>

          <input
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            placeholder="Search saved topics..."
            className="
              h-12
              w-full
              rounded-2xl
              border
              border-black/[0.07]
              bg-white
              pl-11
              pr-4
              text-xs
              outline-none
              focus:border-black/20
              dark:border-white/[0.07]
              dark:bg-[#151619]
              dark:focus:border-white/20
            "
          />

        </div>

        {/* SECTION TITLE */}

        <section className="mt-9">

          <div className="flex items-end justify-between">

            <div>
              <p
                className="
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.18em]
                  text-black/25
                  dark:text-white/25
                "
              >
                Your collection
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Saved topics
              </h2>
            </div>

            <span
              className="
                rounded-full
                bg-black/[0.05]
                px-3 py-1.5
                text-[9px]
                font-semibold
                text-black/40
                dark:bg-white/[0.07]
                dark:text-white/40
              "
            >
              {filteredTopics.length} shown
            </span>

          </div>

        </section>

        {/* TOPICS */}

        <section className="mt-4 space-y-3">

          {filteredTopics.length === 0 ? (

            <div
              className="
                rounded-[25px]
                border
                border-dashed
                border-black/[0.12]
                p-12
                text-center
                dark:border-white/[0.12]
              "
            >
              <div className="text-2xl">
                ♡
              </div>

              <h3 className="mt-3 text-sm font-semibold">
                No saved topics
              </h3>

              <p className="mt-1 text-xs text-black/35 dark:text-white/35">
                Save topics from your Notes page and
                they will appear here.
              </p>
            </div>

          ) : (

            filteredTopics.map((item) => (

              <article
                key={item.id}
                className="
                  rounded-[24px]
                  border
                  border-black/[0.07]
                  bg-white
                  p-5
                  transition
                  hover:-translate-y-0.5
                  hover:shadow-sm
                  dark:border-white/[0.07]
                  dark:bg-[#151619]
                "
              >

                <div className="flex flex-col gap-5 md:flex-row md:items-center">

                  {/* ICON */}

                  <div
                    className="
                      flex h-12 w-12
                      shrink-0
                      items-center justify-center
                      rounded-2xl
                      bg-black
                      text-lg
                      text-white
                      dark:bg-white
                      dark:text-black
                    "
                  >
                    ♡
                  </div>

                  {/* CONTENT */}

                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <span
                        className="
                          rounded-full
                          bg-black/[0.05]
                          px-2 py-1
                          text-[8px]
                          font-semibold
                          text-black/40
                          dark:bg-white/[0.07]
                          dark:text-white/40
                        "
                      >
                        {item.subjectCode}
                      </span>

                      <span
                        className="
                          text-[9px]
                          text-black/25
                          dark:text-white/25
                        "
                      >
                        {item.subject}
                      </span>

                    </div>

                    <h3 className="mt-2 text-sm font-bold">
                      {item.topic}
                    </h3>

                    <p
                      className="
                        mt-1
                        max-w-2xl
                        text-[10px]
                        leading-5
                        text-black/35
                        dark:text-white/35
                      "
                    >
                      {item.description}
                    </p>

                    <p
                      className="
                        mt-2
                        text-[8px]
                        text-black/20
                        dark:text-white/20
                      "
                    >
                      Saved {item.savedAt}
                    </p>

                  </div>

                  {/* ACTIONS */}

                  <div className="flex shrink-0 gap-2">

                    <button
                      className="
                        rounded-xl
                        border
                        border-black/[0.07]
                        px-4 py-2.5
                        text-[9px]
                        font-semibold
                        transition
                        hover:bg-black
                        hover:text-white
                        dark:border-white/[0.07]
                        dark:hover:bg-white
                        dark:hover:text-black
                      "
                    >
                      View
                    </button>

                    <button
                      onClick={() =>
                        removeTopic(item.id)
                      }
                      className="
                        rounded-xl
                        bg-black/[0.04]
                        px-4 py-2.5
                        text-[9px]
                        font-semibold
                        text-black/45
                        transition
                        hover:bg-red-50
                        hover:text-red-600
                        dark:bg-white/[0.05]
                        dark:text-white/40
                        dark:hover:bg-red-500/10
                        dark:hover:text-red-400
                      "
                    >
                      Remove
                    </button>

                  </div>

                </div>

              </article>

            ))

          )}

        </section>

        {/* EMPTY STATE HINT */}

        {savedTopics.length > 0 && (
          <p
            className="
              mt-6
              text-center
              text-[9px]
              text-black/25
              dark:text-white/25
            "
          >
            You can save topics from your AI Notes
            library for quick access later.
          </p>
        )}

      </div>
    </main>
  );
}