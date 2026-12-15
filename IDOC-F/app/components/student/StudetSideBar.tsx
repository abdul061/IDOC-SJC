"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "../ThemeProvider";
import LogoutButton from "../auth/LogoutButton";

export default function StudentSidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  const darkMode = theme === "dark";

  const navigation = [
    {
      group: "Workspace",
      items: [
        {
          name: "Overview",
          href: "/student",
          icon: "◉",
        },
        {
          name: "My Subjects",
          href: "/student/subjects",
          icon: "◇",
        },
        {
          name: "Notes",
          href: "/student/notes",
          icon: "▱",
        },
        { name: "Academic materials", href: "/student/materials", icon: "▤" },
        { name: "Question papers", href: "/student/materials?type=question-papers", icon: "▧" },
        { name: "Important questions", href: "/student/materials?type=important-questions", icon: "✳" },
        { name: "Timetable", href: "/student/timetable", icon: "◷" },
        { name: "Notifications", href: "/student/notifications", icon: "◌" },
        {
          name: "Progress",
          href: "/student/progress",
          icon: "◌",
        },
      ],
    },
    {
      group: "Personal",
      items: [
        { name: "Saved materials", href: "/student/materials?saved=true", icon: "♡" },
        {
          name: "Saved topics",
          href: "/student/saved-topics",
          icon: "♡",
        },
        {
          name: "Profile",
          href: "/student/profile",
          icon: "◉",
        },
        {
          name: "Settings",
          href: "/student/settings",
          icon: "⚙",
        },
      ],
    },
  ];

  return (
    <aside
      className={`
        hidden w-[250px] shrink-0
        lg:flex lg:flex-col
        border-r
        transition-colors duration-200

        ${
          darkMode
            ? "border-white/[0.06] bg-[#111216] text-white"
            : "border-black/[0.06] bg-white text-[#111216]"
        }
      `}
    >
      {/* BRAND */}

      <div className="flex h-20 items-center px-7">
        <div className="flex items-center gap-2">

          <div
            className={`
              flex h-8 w-8
              items-center justify-center
              rounded-xl
              text-sm font-bold

              ${
                darkMode
                  ? "bg-white text-black"
                  : "bg-[#111216] text-white"
              }
            `}
          >
            ✦
          </div>

          <span className="text-lg font-semibold tracking-tight">
            acadia
          </span>

        </div>
      </div>

      {/* NAVIGATION */}

      <div className="flex-1 overflow-y-auto px-4">

        {navigation.map((section) => (
          <div
            key={section.group}
            className="first:mt-0 mt-2"
          >

            <p
              className={`
                px-3
                pb-3
                pt-5
                text-[10px]
                font-semibold
                uppercase
                tracking-[0.18em]

                ${
                  darkMode
                    ? "text-white/30"
                    : "text-black/30"
                }
              `}
            >
              {section.group}
            </p>

            {section.items.map((item) => {

              const route = item.href.split("?")[0];
              const isActive =
                route === "/student"
                  ? pathname === "/student"
                  : pathname.startsWith(route);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    mt-1
                    flex w-full
                    items-center gap-3
                    rounded-xl
                    px-3 py-2.5
                    text-sm
                    transition

                    ${
                      isActive
                        ? darkMode
                          ? "bg-white/10 font-medium text-white"
                          : "bg-black/[0.06] font-medium text-black"
                        : darkMode
                          ? "text-white/50 hover:bg-white/5 hover:text-white"
                          : "text-black/45 hover:bg-black/[0.04] hover:text-black"
                    }
                  `}
                >
                  <span className="flex w-4 justify-center">
                    {item.icon}
                  </span>

                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}

      </div>

      {/* THEME TOGGLE */}

      <div className="px-4 pb-3">

        <button
          onClick={toggleTheme}
          className={`
            flex w-full
            items-center gap-3
            rounded-xl
            px-3 py-2.5
            text-xs
            font-medium
            transition

            ${
              darkMode
                ? "text-white/50 hover:bg-white/5 hover:text-white"
                : "text-black/50 hover:bg-black/[0.04] hover:text-black"
            }
          `}
        >

          <span className="flex w-4 justify-center text-sm">
            {darkMode ? "☀" : "☾"}
          </span>

          {darkMode ? "Light mode" : "Dark mode"}

        </button>

      </div>

      {/* LOGOUT */}

      <div className="px-4 pb-3">
        <LogoutButton label="Sign out" />
      </div>

      {/* SEMESTER PROGRESS */}

      <div className="p-4 pt-1">

        <div
          className={`
            rounded-2xl
            border
            p-4

            ${
              darkMode
                ? "border-white/[0.08] bg-white/[0.04]"
                : "border-black/[0.07] bg-black/[0.025]"
            }
          `}
        >

          <div className="mb-3 flex items-center justify-between">

            <span
              className={`
                text-xs
                ${
                  darkMode
                    ? "text-white/40"
                    : "text-black/40"
                }
              `}
            >
              Semester progress
            </span>

            <span className="text-xs font-medium">
              68%
            </span>

          </div>

          <div
            className={`
              h-1.5
              overflow-hidden
              rounded-full

              ${
                darkMode
                  ? "bg-white/10"
                  : "bg-black/[0.07]"
              }
            `}
          >
            <div
              className={`
                h-full
                w-[68%]
                rounded-full

                ${
                  darkMode
                    ? "bg-white"
                    : "bg-[#111216]"
                }
              `}
            />
          </div>

          <p
            className={`
              mt-3
              text-[11px]
              leading-4

              ${
                darkMode
                  ? "text-white/30"
                  : "text-black/35"
              }
            `}
          >
            Keep going. You&apos;re making steady progress.
          </p>

        </div>

      </div>

    </aside>
  );
}
