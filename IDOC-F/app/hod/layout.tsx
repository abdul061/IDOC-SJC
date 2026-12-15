"use client";

import HODSidebar from "../components/hod/HODSideBar";
import RoleGuard from "../components/auth/RoleGuard";

const navigation = [
  {
    group: "ACADEMICS",
    items: [
      { name: "Overview", href: "/hod" },
    //   { name: "Courses", href: "/hod/courses" },
      { name: "Classes", href: "/hod/classes" },
      { name: "Subjects", href: "/hod/subjects" },
      { name: "Syllabus", href: "/hod/syllabus" },
      { name: "Academic operations", href: "/hod/operations" },
      { name: "Working days", href: "/hod/timetable/working-days" },
      { name: "Timetable", href: "/hod/timetable" },
    ],
  },
  {
    group: "MANAGEMENT",
    items: [
      { name: "Staff", href: "/hod/staff" },
      { name: "Assignments", href: "/hod/assignments" },
      { name: "Mentors", href: "/hod/mentors" },
      { name: "Performance", href: "/hod/performance" },
      { name: "Profile", href: "/hod/profile" },
    ],
  },
];

export default function HODLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["hod"]}>
      <div className="flex min-h-screen bg-[#f4f5f7] dark:bg-[#0d0e10]">
        
        <HODSidebar navigation={navigation} />

        <main className="min-w-0 flex-1">
          {children}
        </main>

      </div>
    </RoleGuard>
  );
}
