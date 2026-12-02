"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

import { getUserRole, ROLE_DASHBOARD } from "@/lib/auth";

interface RoleGuardProps {
  allowedRoles: string[];
  children: React.ReactNode;
}

/**
 * RoleGuard restricts access to a route based on the user's role.
 *
 * - No token → redirect to /login
 * - Role not in allowedRoles → redirect to the user's own dashboard
 * - Role matches → render children
 */
export default function RoleGuard({
  allowedRoles,
  children,
}: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const currentRole = getUserRole();
    setRole(currentRole);

    if (!currentRole) {
      // Not authenticated → send to login
      router.replace("/login");
      setChecked(true);
      return;
    }

    if (!allowedRoles.includes(currentRole)) {
      // Authenticated but wrong role → send to their own dashboard
      const dashboard = ROLE_DASHBOARD[currentRole] || "/login";
      if (pathname !== dashboard) {
        router.replace(dashboard);
      }
      setChecked(true);
      return;
    }

    // Correct role → allow access
    setChecked(true);
  }, [allowedRoles, router, pathname]);

  // Don't render children until we've verified the role
  if (!checked) {
    return null;
  }

  return <>{children}</>;
}
