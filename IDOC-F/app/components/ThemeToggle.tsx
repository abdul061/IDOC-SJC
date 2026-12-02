"use client";

import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, preference, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title={`Theme: ${preference}. Activate to change preference.`}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.07] bg-white transition hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
    >
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}
