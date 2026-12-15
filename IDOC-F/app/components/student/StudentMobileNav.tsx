"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "../auth/LogoutButton";

const primary = [
  { name: "Home", href: "/student", icon: "⌂" },
  { name: "Notes", href: "/student/notes", icon: "▱" },
  { name: "Papers", href: "/student/materials?type=question-papers", icon: "▧" },
  { name: "Timetable", href: "/student/timetable", icon: "◷" },
];
const more = [
  { name: "Profile", href: "/student/profile", icon: "◉" },
  { name: "Important questions", href: "/student/materials?type=important-questions", icon: "✳" },
  { name: "Saved materials", href: "/student/materials?saved=true", icon: "♡" },
  { name: "Notifications", href: "/student/notifications", icon: "◌" },
  { name: "All materials", href: "/student/materials", icon: "▤" },
];

export default function StudentMobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = more.some(item => pathname === item.href.split("?")[0]);
  return <>
    {open && <><button aria-label="Close navigation menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/25 lg:hidden" /><nav aria-label="More student destinations" className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 rounded-2xl border border-border bg-surface p-2 shadow-xl lg:hidden">{more.map(item => <Link key={item.name} href={item.href} onClick={() => setOpen(false)} aria-current={pathname === item.href.split("?")[0] ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm text-foreground hover:bg-surface-raised focus-visible:outline-2"><span aria-hidden="true" className="w-5 text-center text-primary">{item.icon}</span>{item.name}</Link>)}<LogoutButton label="Sign out" /></nav></>}
    <nav aria-label="Student navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface/95 px-1 pt-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgb(0_0_0_/_0.06)] backdrop-blur lg:hidden">
      {primary.map(item => {
        const active = item.href === "/student" ? pathname === item.href : pathname.startsWith(item.href.split("?")[0]);
        return <Link key={item.name} href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium ${active ? "text-primary" : "text-muted"}`}><span aria-hidden="true" className="text-lg leading-5">{item.icon}</span>{item.name}</Link>;
      })}
      <button aria-label="More student destinations" aria-expanded={open} onClick={() => setOpen(value => !value)} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium ${open || current ? "text-primary" : "text-muted"}`}><span aria-hidden="true" className="text-lg leading-5">•••</span>More</button>
    </nav>
  </>;
}
