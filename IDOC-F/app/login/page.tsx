"use client";

import Link from "next/link";
import { useState,useEffect } from "react";

import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast/ToastContext";
import { onboardingService } from "@/services/onboarding";
export default function LoginPage() {
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("student");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const router = useRouter();

useEffect(() => {
  let active = true;
  const checkExistingSession = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const data = await response.json();
      if (!active || !response.ok) return;

      if (data.accessToken) {
        localStorage.setItem("accessToken", data.accessToken);
      }

      if (data.user?.role) {
        const target = data.user.redirectTo || `/${data.user.role}`;
        router.replace(target);
      }
    } catch (error) {
      console.error("SESSION CHECK ERROR:", error);
    }
  };

  void checkExistingSession();
  return () => {
    active = false;
  };
}, [router]);
const handleLogin = async () => {
  console.log("LOGIN CLICKED");

  setLoading(true);

  try {
    console.log("🔥 HANDLE LOGIN CALLED");
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }
    console.log("LOGIN SUCCESS:", data);
    if (data.user.role !== role) {
      throw new Error(
        `This account is registered as ${data.user.role}, not ${role}.`
      );
    }

    localStorage.setItem("accessToken", data.accessToken);

    let destination = data.user.redirectTo || `/${data.user.role}`;
    try {
      const sessionUser = await onboardingService.getSessionMe();
      if (sessionUser?.redirectTo) {
        destination = sessionUser.redirectTo;
      }
    } catch {
      // Fall back to redirectTo returned by login
    }

    showToast({
      type: "success",
      title: "Welcome back!",
      message: `Signed in as ${data.user.name}`,
      duration: 3000,
    });

    router.push(destination);
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    showToast({
      type: "error",
      title: "Login failed",
      message:
        error instanceof Error
          ? error.message
          : "Something went wrong",
      duration: 4000,
    });
  } finally {
    setLoading(false);
  }
};
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f5f3] text-[#111]">

      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">

        {/* LEFT — BRAND / INTRO */}

        <section className="relative hidden overflow-hidden bg-[#111214] text-white lg:flex">

          {/* Decorative circles */}

          <div className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full border border-white/[0.05]" />

          <div className="absolute bottom-[-180px] right-[-120px] h-[500px] w-[500px] rounded-full border border-white/[0.05]" />

          <div className="relative flex w-full flex-col justify-between p-12 xl:p-16">

            {/* Logo */}

            <Link href="/" className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xs font-bold text-black">
                A
              </div>

              <div>

                <p className="text-sm font-bold tracking-[-0.03em]">
                  Relearn
                </p>

                <p className="mt-0.5 text-[8px] uppercase tracking-[0.2em] text-white/30">
                  Academic Intelligence
                </p>

              </div>

            </Link>

            {/* Main */}

            <div className="relative max-w-xl">

              <div className="mb-6 flex items-center gap-2">

                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  Academic workspace
                </span>

              </div>

              <h1 className="text-5xl font-bold leading-[0.95] tracking-[-0.07em] xl:text-7xl">
                Welcome
                <br />
                back.
              </h1>

              <p className="mt-7 max-w-md text-sm leading-7 text-white/35">
                Continue managing, teaching and learning through one
                connected academic environment.
              </p>

              {/* Mini workflow */}

              <div className="mt-12 space-y-2">

                {[
                  ["01", "Students", "Learn with clarity"],
                  ["02", "Faculty", "Teach with direction"],
                  ["03", "HOD", "Manage with insight"],
                ].map(([number, title, text]) => (

                  <div
                    key={number}
                    className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
                  >

                    <span className="text-[9px] font-bold text-white/20">
                      {number}
                    </span>

                    <div className="h-7 w-px bg-white/[0.08]" />

                    <div className="flex-1">

                      <p className="text-xs font-semibold">
                        {title}
                      </p>

                      <p className="mt-1 text-[9px] text-white/25">
                        {text}
                      </p>

                    </div>

                    <span className="text-white/15">
                      →
                    </span>

                  </div>

                ))}

              </div>

            </div>

            <p className="text-[9px] uppercase tracking-[0.15em] text-white/20">
              Better teaching starts here.
            </p>

          </div>

        </section>

        {/* RIGHT — LOGIN */}

        <section className="flex min-h-screen items-center justify-center px-6 py-10">

          <div className="w-full max-w-[430px]">

            {/* Mobile logo */}

            <div className="mb-14 lg:hidden">

              <Link href="/" className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white">
                  A
                </div>

                <div>

                  <p className="text-sm font-bold">
                    Relearn
                  </p>

                  <p className="text-[8px] uppercase tracking-[0.2em] text-black/30">
                    Academic Intelligence
                  </p>

                </div>

              </Link>

            </div>

            {/* Heading */}

            <div>

              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-black/30">
                Sign in
              </p>

              <h2 className="mt-4 text-4xl font-bold tracking-[-0.06em]">
                Your workspace
              </h2>

              <p className="mt-3 text-sm leading-6 text-black/40">
                Sign in to continue to your academic dashboard.
              </p>

            </div>

            {/* Role selector */}

            <div className="mt-9">

              <label className="text-[9px] font-bold uppercase tracking-[0.15em] text-black/30">
                I am a
              </label>

              <div className="mt-2 grid grid-cols-3 gap-2">

                {[
                  ["student", "Student"],
                  ["staff", "Staff"],
                  ["hod", "HOD"],
                ].map(([value, label]) => (

                  <button
                    key={value}
                    type="button"
                    onClick={() => setRole(value)}
                    className={`rounded-xl border px-3 py-3 text-[10px] font-semibold transition ${
                      role === value
                        ? "border-black bg-black text-white"
                        : "border-black/[0.07] bg-white text-black/40 hover:text-black"
                    }`}
                  >
                    {label}
                  </button>

                ))}

              </div>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleLogin}
              className="mt-7 space-y-5"
            >

              {/* EMAIL */}

              <div>

                <label
                  htmlFor="email"
                  className="text-[9px] font-bold uppercase tracking-[0.15em] text-black/30"
                >
                  College email
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="you@college.edu"
                  value={email}
    onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-2 h-13 w-full rounded-xl border border-black/[0.08] bg-white px-4 text-sm outline-none transition placeholder:text-black/20 focus:border-black focus:ring-4 focus:ring-black/[0.03]"
                />

              </div>

              {/* PASSWORD */}

              <div>

                <div className="flex items-center justify-between">

                  <label
                    htmlFor="password"
                    className="text-[9px] font-bold uppercase tracking-[0.15em] text-black/30"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    className="text-[9px] font-semibold text-black/35 hover:text-black"
                  >
                    Forgot password?
                  </button>

                </div>

                <div className="relative mt-2">

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-13 w-full rounded-xl border border-black/[0.08] bg-white px-4 pr-20 text-sm outline-none transition placeholder:text-black/20 focus:border-black focus:ring-4 focus:ring-black/[0.03]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-semibold text-black/35 hover:text-black"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

              </div>

              {/* REMEMBER */}

              <label className="flex cursor-pointer items-center gap-2 pt-1">

                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded border-black/20"
                />

                <span className="text-[10px] text-black/40">
                  Keep me signed in
                </span>

              </label>

              {/* BUTTON */}

              <button
                
                type="button"
                onClick={() => {
                handleLogin();
                }}
                className="group flex h-13 w-full items-center justify-center gap-4 rounded-xl bg-black text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/10"
              >

                {loading ? "Signing in..." : "Sign in"}

                <span className="transition group-hover:translate-x-1">
                  →
                </span>

              </button>

            </form>

            {/* SECURITY */}

            <div className="mt-8 flex items-center justify-center gap-2">

              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              <p className="text-[9px] text-black/30">
                Secure institutional access
              </p>

            </div>

            {/* BACK */}

            <div className="mt-10 text-center">

              <Link
                href="/"
                className="text-[10px] font-semibold text-black/35 transition hover:text-black"
              >
                ← Back to homepage
              </Link>

            </div>

          </div>

        </section>

      </div>

    </main>
  );
}