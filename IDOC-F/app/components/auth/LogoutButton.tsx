"use client";

import { logout } from "@/lib/auth";

interface LogoutButtonProps {
  label?: string;
  className?: string;
}

/**
 * Reusable logout button. Calls the logout API, clears the access token,
 * and redirects to the login page.
 */
export default function LogoutButton({
  label = "Logout",
  className = "",
}: LogoutButtonProps) {
  const handleLogout = () => {
    logout();
  };

  return (
    <button
      onClick={handleLogout}
      className={`
        flex w-full items-center gap-2
        rounded-xl
        px-3 py-2
        text-[10px] font-semibold
        border border-black/[0.08]
        bg-white
        text-black
        transition
        hover:bg-black/[0.04]

        dark:border-white/[0.08]
        dark:bg-white/[0.05]
        dark:text-white
        dark:hover:bg-white/[0.08]

        ${className}
      `}
    >
      <span className="text-xs">↗</span>
      {label}
    </button>
  );
}
