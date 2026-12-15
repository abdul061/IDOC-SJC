"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../auth/LogoutButton";

export default function StaffSidebar() {
  const pathname = usePathname();

  const navigation = [
    {
      group: "Teaching",
      items: [
        {
          name: "Overview",
          icon: "◉",
          path: "/staff",
        },
        {
          name: "My Subjects",
          icon: "◇",
          path: "/staff/subjects",
        },
        {
          name: "Teaching Studio",
          icon: "✦",
          path: "/staff/teaching-studio",
        },
        {
          name: "Content",
          icon: "▱",
          path: "/staff/content",
        },
        { name: "Academic materials", icon: "▤", path: "/staff/materials" },
        {
          name: "Timetable",
          icon: "◷",
          path: "/staff/timetable",
        },
      ],
    },
    {
      group: "Workspace",
      items: [
        {
          name: "Saved plans",
          icon: "◌",
          path: "/staff/saved-plans",
        },
        {
          name: "Profile",
          icon: "◉",
          path: "/staff/profile",
        },
        {
          name: "Settings",
          icon: "⚙",
          path: "/staff/settings",
        },
      ],
    },
  ];

  return (
    <aside
      className="
        hidden w-[250px] shrink-0
        border-r border-black/[0.06]
        bg-[#111216] text-white
        lg:flex lg:flex-col
      "
    >
      {/* LOGO */}
      <div className="flex h-20 items-center px-7">
        <div className="flex items-center gap-2">

          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-sm font-bold text-black">
            ✦
          </div>

          <span className="text-lg font-semibold tracking-tight">
            acadia
          </span>

        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 overflow-y-auto px-4">

        {navigation.map((section) => (
          <div
            key={section.group}
            className="mt-6 first:mt-2"
          >

            <p className="
              px-3 pb-3
              text-[10px] font-semibold
              uppercase tracking-[0.18em]
              text-white/30
            ">
              {section.group}
            </p>

            {section.items.map((item) => {

              const active =
                item.path === "/staff"
                  ? pathname === "/staff"
                  : pathname.startsWith(item.path);

              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`
                    mt-1 flex w-full
                    items-center gap-3
                    rounded-xl
                    px-3 py-2.5
                    text-sm
                    transition

                    ${
                      active
                        ? "bg-white/10 font-medium text-white"
                        : "text-white/45 hover:bg-white/5 hover:text-white"
                    }
                  `}
                >

                  <span className="w-4 text-center text-xs">
                    {item.icon}
                  </span>

                  {item.name}

                </Link>
              );
            })}

          </div>
        ))}

      </nav>

      {/* PROFILE */}
      <div className="mt-auto p-4">

        <div className="
          flex items-center gap-3
          rounded-2xl
          border border-white/[0.08]
          bg-white/[0.04]
          p-3
        ">

          <div className="
            flex h-9 w-9
            items-center justify-center
            rounded-xl
            bg-white
            text-xs font-bold
            text-black
          ">
            P
          </div>

          <div className="min-w-0">

            <p className="truncate text-xs font-semibold">
              Professor
            </p>

            <p className="mt-0.5 text-[10px] text-white/30">
              Faculty member
            </p>

          </div>

          <span className="ml-auto text-xs text-white/20">
            ⋮
          </span>

        </div>

      </div>

      {/* LOGOUT */}
      <div className="px-4 pb-6">
        <LogoutButton label="Sign out" />
      </div>

    </aside>
  );
}
