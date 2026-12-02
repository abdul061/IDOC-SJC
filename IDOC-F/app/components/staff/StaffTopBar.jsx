"use client";

import LogoutButton from "../auth/LogoutButton";

export default function StaffTopBar({ onMenuClick }) {
  return (
    <header
      className="
        sticky top-0 z-40
        flex h-20 shrink-0 items-center justify-between
        border-b border-black/[0.06]
        bg-white/80 px-5
        backdrop-blur-xl

        dark:border-white/[0.06]
        dark:bg-[#111216]/80

        md:px-10
      "
    >
      {/* LEFT */}
      <div className="flex items-center gap-3">

        {/* MOBILE BURGER */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="
            flex h-9 w-9 items-center justify-center
            rounded-xl
            border border-black/[0.07]
            bg-white
            text-black
            transition
            hover:bg-black/[0.04]

            dark:border-white/[0.08]
            dark:bg-white/[0.05]
            dark:text-white
            dark:hover:bg-white/[0.08]

            lg:hidden
          "
        >
          <span className="flex flex-col gap-1">
            <span className="h-[1.5px] w-4 bg-current" />
            <span className="h-[1.5px] w-4 bg-current" />
            <span className="h-[1.5px] w-4 bg-current" />
          </span>
        </button>

        {/* TITLE */}
        <div>
          <p className="text-xs text-black/40 dark:text-white/40">
            Faculty workspace
          </p>

          <h1 className="mt-0.5 text-sm font-semibold">
            Good morning, Professor
          </h1>
        </div>

      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-2">

        {/* SEARCH */}
        <button
          type="button"
          className="
            hidden rounded-xl
            border border-black/[0.07]
            bg-white
            px-4 py-2
            text-xs font-medium
            shadow-sm

            dark:border-white/[0.08]
            dark:bg-white/[0.05]

            sm:block
          "
        >
          Search ⌘K
        </button>

        {/* NOTIFICATION */}
        <button
          type="button"
          aria-label="Notifications"
          className="
            flex h-9 w-9 items-center justify-center
            rounded-xl
            border border-black/[0.07]
            bg-white

            dark:border-white/[0.08]
            dark:bg-white/[0.05]
          "
        >
          ♧
        </button>

        {/* LOGOUT */}
        <LogoutButton label="Sign out" className="hidden sm:flex" />

        {/* PROFILE */}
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
          P
        </div>

      </div>
    </header>
  );
}