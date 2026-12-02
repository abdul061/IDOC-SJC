import StudentSidebar from '../components/student/StudetSideBar';
import StudentMobileNav from '../components/student/StudentMobileNav';
import RoleGuard from '../components/auth/RoleGuard';

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["student"]}>
      <div className="flex min-h-screen overflow-x-clip bg-background text-foreground">

        <StudentSidebar />

        <div className="min-w-0 flex-1 pb-20 lg:pb-0">
          {children}
        </div>
        <StudentMobileNav />

      </div>
    </RoleGuard>
  );
}
