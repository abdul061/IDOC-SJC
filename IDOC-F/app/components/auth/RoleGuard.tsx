"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getUserRole, ROLE_DASHBOARD } from "@/lib/auth";
import { onboardingService } from "@/services/onboarding";

interface RoleGuardProps {
  allowedRoles: string[];
  requireCompletedProfile?: boolean;
  children: React.ReactNode;
}

const emptySubscribe = () => () => {};

/**
 * RoleGuard restricts access to a route based on role AND onboarding status.
 *
 * - Unauthenticated -> /admin/login (for admin) or /login
 * - Wrong role -> user's resolved redirectTo/dashboard
 * - Incomplete or pending profile (when requireCompletedProfile is true) -> onboarding/pending
 */
export default function RoleGuard({
  allowedRoles,
  requireCompletedProfile = true,
  children,
}: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentRole = useSyncExternalStore(
    emptySubscribe,
    () => getUserRole(),
    () => "__ssr__"
  );
  const [verifiedPath, setVerifiedPath] = useState<string | null>(null);

  const roleMatches =
    currentRole !== "__ssr__" &&
    currentRole !== null &&
    allowedRoles.includes(currentRole);

  useEffect(() => {
    if (currentRole === "__ssr__") return;

    if (!currentRole) {
      const loginRoute = allowedRoles.includes("admin") ? "/admin/login" : "/login";
      router.replace(loginRoute);
      return;
    }

    if (!allowedRoles.includes(currentRole)) {
      const dashboard = ROLE_DASHBOARD[currentRole] || "/login";
      if (pathname !== dashboard) {
        router.replace(dashboard);
      }
      return;
    }

    // Admin routes do not go through academic onboarding
    if (currentRole === "admin" || !requireCompletedProfile) {
      const t = setTimeout(() => setVerifiedPath(pathname), 0);
      return () => clearTimeout(t);
    }

    let cancelled = false;
    onboardingService
      .getSessionMe()
      .then((session) => {
        if (cancelled) return;
        const isOnboardingPath = pathname.startsWith("/onboarding");

        if (!session.profileCompleted || session.onboardingStatus !== "APPROVED") {
          const target = session.redirectTo || "/onboarding/pending";
          if (pathname !== target) {
            router.replace(target);
            return;
          }
          setVerifiedPath(pathname);
          return;
        }

        // Approved user trying to visit /onboarding -> send to their dashboard
        if (isOnboardingPath) {
          const target = session.dashboardRoute || ROLE_DASHBOARD[session.role];
          if (pathname !== target) {
            router.replace(target);
            return;
          }
        }

        setVerifiedPath(pathname);
      })
      .catch(() => {
        if (cancelled) return;
        // Token invalid/expired and refresh failed -> send to login
        const stillHasToken = Boolean(localStorage.getItem("accessToken"));
        if (!stillHasToken) {
          router.replace("/login");
        } else {
          setVerifiedPath(pathname);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentRole, allowedRoles, requireCompletedProfile, router, pathname]);

  if (!roleMatches) {
    return null;
  }

  if (currentRole !== "admin" && requireCompletedProfile && verifiedPath !== pathname) {
    return null;
  }

  return <>{children}</>;
}
