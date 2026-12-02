"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "light" | "dark";
type ThemePreference = Theme | "system";
interface ThemeContextType { theme: Theme; preference: ThemePreference; toggleTheme: () => void; setPreference: (value: ThemePreference) => void }
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [theme, setTheme] = useState<Theme>("light");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark" || saved === "system") setPreference(saved);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const effective: Theme = preference === "system" ? (media.matches ? "dark" : "light") : preference;
      setTheme(effective);
      document.documentElement.classList.toggle("dark", effective === "dark");
      document.documentElement.classList.toggle("light", preference === "light");
      document.documentElement.style.colorScheme = effective;
    };
    apply();
    if (preference === "system") media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  useEffect(() => { if (hydrated) localStorage.setItem("theme", preference); }, [hydrated, preference]);
  const toggleTheme = useCallback(() => setPreference(current => current === "system" ? "light" : current === "light" ? "dark" : "system"), []);
  return <ThemeContext.Provider value={{ theme, preference, toggleTheme, setPreference }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
