"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "../ThemeProvider";
import LogoutButton from "../auth/LogoutButton";

interface HODSidebarProps {
  navigation: {
    group: string;
    items: {
      name: string;
      href: string;
    }[];
  }[];
}

export default function HODSidebar({
  navigation,
}: HODSidebarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  const getIcon = (item: string) => {
    switch (item) {
      case "Overview":
        return "◉";
      case "Courses":
        return "◇";
      case "Classes":
        return "▦";
      case "Subjects":
        return "▤";
      case "Syllabus":
        return "≡";
      case "Staff":
        return "♙";
      case "Assignments":
        return "↗";
      case "Mentors":
        return "◎";
      case "Performance":
        return "◒";
      case "Academic operations":
        return "▤";
      case "Working days":
        return "☀";
      case "Timetable":
        return "◷";
      case "Profile":
        return "◉";
      default:
        return "◌";
    }
  };

  return (
    <aside
      className="
        hidden w-[255px] shrink-0
        lg:flex lg:flex-col

        border-r border-black/[0.06]
        bg-white text-[#111216]

        dark:border-white/[0.06]
        dark:bg-[#111216]
        dark:text-white
      "
    >
      {/* BRAND */}
      <div className="flex h-20 items-center px-7">
        <div className="flex items-center gap-2">
          <div
            className="
              flex h-8 w-8 items-center justify-center
              rounded-xl
              bg-[#111216] text-sm font-bold text-white

              dark:bg-white
              dark:text-black
            "
          >
            ✦
          </div>

          <span className="text-lg font-semibold tracking-tight">
            acadia
          </span>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 overflow-y-auto px-4 pb-5">
        {navigation.map((section) => (
          <div
            key={section.group}
            className="mt-6 first:mt-2"
          >
            <p
              className="
                px-3 pb-2
                text-[9px] font-semibold uppercase tracking-[0.18em]
                text-black/30
                dark:text-white/25
              "
            >
              {section.group}
            </p>

            {section.items.map((item) => {
              const isActive =
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    mt-1 flex w-full items-center gap-3
                    rounded-xl px-3 py-2.5
                    text-sm transition

                    ${
                      isActive
                        ? `
                          bg-black/[0.06]
                          font-medium text-black
                          dark:bg-white/10
                          dark:text-white
                        `
                        : `
                          text-black/40
                          hover:bg-black/[0.04]
                          hover:text-black

                          dark:text-white/40
                          dark:hover:bg-white/5
                          dark:hover:text-white
                        `
                    }
                  `}
                >
                  <span className="flex w-4 justify-center text-xs">
                    {getIcon(item.name)}
                  </span>

                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* THEME TOGGLE */}
      <div className="px-4 pb-3">
        <button
          onClick={toggleTheme}
          className="
            flex w-full items-center gap-3
            rounded-xl px-3 py-2.5
            text-xs font-medium
            transition

            text-black/50
            hover:bg-black/[0.04]
            hover:text-black

            dark:text-white/50
            dark:hover:bg-white/5
            dark:hover:text-white
          "
        >
          <span className="flex w-4 justify-center text-sm">
            {theme === "light" ? "☾" : "☀"}
          </span>

          <span>
            {theme === "light"
              ? "Dark mode"
              : "Light mode"}
          </span>
        </button>
      </div>

      {/* HOD PROFILE */}
      <div className="p-4 pt-1">
        <div
          className="
            flex items-center gap-3
            rounded-2xl border p-3

            border-black/[0.07]
            bg-black/[0.025]

            dark:border-white/[0.08]
            dark:bg-white/[0.04]
          "
        >
          <div
            className="
              flex h-9 w-9 items-center justify-center
              rounded-xl
              bg-[#111216]
              text-xs font-bold text-white

              dark:bg-white
              dark:text-black
            "
          >
            H
          </div>

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">
              HOD / Administrator
            </p>

            <p
              className="
                mt-0.5 text-[10px]
                text-black/30
                dark:text-white/30
              "
            >
              Academic coordinator
            </p>
          </div>

          <span
            className="
              ml-auto text-xs
              text-black/20
              dark:text-white/20
            "
          >
            ⋮
          </span>
        </div>
      </div>

      {/* LOGOUT */}
      <div className="px-4 pb-3">
        <LogoutButton label="Sign out" />
      </div>
    </aside>
  );
}
