"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/toast/ToastContext";
import { ROLE_DASHBOARD } from "@/lib/auth";
import ThemeToggle from "@/app/components/ThemeToggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminLoginPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const checkExistingSession = async () => {
      if (!API_URL) return;
      try {
        const response = await fetch(`${API_URL}/api/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (!response.ok) return;
        const data = await response.json();
        if (data.accessToken) {
          localStorage.setItem("accessToken", data.accessToken);
        }
        if (data.user?.role === "admin") {
          router.replace("/admin/dashboard");
        } else if (data.user?.role && ROLE_DASHBOARD[data.user.role]) {
          router.replace(ROLE_DASHBOARD[data.user.role]);
        }
      } catch {
        // Ignore silent session check errors
      }
    };

    checkExistingSession();
  }, [router]);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter your administrator email and password.");
      return;
    }

    if (!API_URL) {
      setErrorMessage("NEXT_PUBLIC_API_URL is not configured.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || "Invalid email or password");
      }

      if (data.user?.role !== "admin") {
        throw new Error(
          `Access denied: this account has role "${data.user?.role || "unknown"}". Administrator credentials are required.`
        );
      }

      localStorage.setItem("accessToken", data.accessToken);

      showToast({
        type: "success",
        title: "Welcome back!",
        message: `Signed in as ${data.user.name}`,
        duration: 3000,
      });

      router.replace("/admin/dashboard");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Authentication failed";
      setErrorMessage(msg);
      showToast({
        type: "error",
        title: "Admin login failed",
        message: msg,
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f5f3] text-[#111] dark:bg-[#0c0d0f] dark:text-white">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Branding Panel */}
        <section className="relative hidden overflow-hidden bg-[#111214] text-white lg:flex">
          <div className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full border border-white/[0.05]" />
          <div className="absolute bottom-[-180px] right-[-120px] h-[500px] w-[500px] rounded-full border border-white/[0.05]" />

          <div className="relative flex w-full flex-col justify-between p-12 xl:p-16">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xs font-bold text-black">
                ID
              </div>
              <div>
                <p className="text-sm font-bold tracking-[-0.03em]">IDOC · Relearn</p>
                <p className="mt-0.5 text-[9px] uppercase tracking-[0.2em] text-white/40">
                  Institution Administration
                </p>
              </div>
            </Link>

            <div className="max-w-xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
                  Verified Administrator Portal
                </span>
              </div>

              <h1 className="text-5xl font-bold leading-[0.95] tracking-[-0.06em] xl:text-6xl">
                Academic
                <br />
                Governance.
              </h1>

              <p className="mt-6 max-w-md text-sm leading-7 text-white/45">
                Manage the authoritative institutional calendar, six-day timetable rotation, holidays, special working days, and institution-wide announcements.
              </p>

              <div className="mt-10 space-y-2.5">
                {[
                  ["01", "Academic Calendar", "Authoritative holidays & working-day overrides"],
                  ["02", "Day Order Rotation", "Centralized 1–6 rotation synchronized across portals"],
                  ["03", "Role Security", "Strict admin-only governance controls"],
                ].map(([num, title, desc]) => (
                  <div
                    key={num}
                    className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
                  >
                    <span className="text-[10px] font-bold text-white/30">{num}</span>
                    <div className="h-7 w-px bg-white/[0.08]" />
                    <div>
                      <p className="text-xs font-semibold">{title}</p>
                      <p className="mt-0.5 text-[11px] text-white/40">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[10px] uppercase tracking-[0.16em] text-white/25">
              IDOC Academic Intelligence Platform
            </p>
          </div>
        </section>

        {/* Right Login Form */}
        <section className="flex min-h-screen flex-col justify-center px-6 py-10">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="mb-8 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5 lg:hidden">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
                  ID
                </div>
                <div>
                  <p className="text-sm font-bold">IDOC Admin</p>
                  <p className="text-[9px] uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
                    Relearn Platform
                  </p>
                </div>
              </Link>
              <div className="ml-auto">
                <ThemeToggle />
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
                Administrator Sign In
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                IDOC Admin Portal
              </h2>
              <p className="mt-2 text-sm text-black/50 dark:text-white/50">
                Sign in with an administrator account to continue.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[10px] font-bold uppercase tracking-[0.16em] text-black/50 dark:text-white/50"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@institution.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-2 h-12 w-full rounded-xl border border-black/[0.1] bg-white px-4 text-sm text-black outline-none transition placeholder:text-black/25 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 dark:border-white/[0.1] dark:bg-[#151619] dark:text-white dark:placeholder:text-white/25"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[10px] font-bold uppercase tracking-[0.16em] text-black/50 dark:text-white/50"
                >
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 w-full rounded-xl border border-black/[0.1] bg-white px-4 pr-12 text-sm text-black outline-none transition placeholder:text-black/25 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 dark:border-white/[0.1] dark:bg-[#151619] dark:text-white dark:placeholder:text-white/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-black/45 hover:text-black dark:text-white/45 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/90"
              >
                {loading ? "Verifying credentials..." : "Sign in to Admin Portal →"}
              </button>
            </form>

            <div className="mt-8 flex items-center justify-between border-t border-black/[0.06] pt-5 text-xs text-black/50 dark:border-white/[0.08] dark:text-white/50">
              <Link href="/login" className="hover:text-black dark:hover:text-white">
                Student / Faculty / HOD Login
              </Link>
              <Link href="/" className="hover:text-black dark:hover:text-white">
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
