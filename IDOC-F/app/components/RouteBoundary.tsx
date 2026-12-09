"use client";

import Link from "next/link";

interface RouteErrorViewProps {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  backHref?: string;
  backLabel?: string;
}

/**
 * Shared error boundary view used across Next.js route segments.
 */
export function RouteErrorView({
  error,
  reset,
  title = "Something went wrong",
  backHref = "/",
  backLabel = "Go home",
}: RouteErrorViewProps) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f7f5] px-6 text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
      <div className="w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-8 text-center shadow-sm dark:border-white/[0.08] dark:bg-[#151619]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-lg font-bold text-red-600 dark:bg-red-950/40 dark:text-red-400">
          !
        </div>
        <h1 className="mt-5 text-lg font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-xs leading-5 text-black/50 dark:text-white/50">
          {error?.message || "An unexpected error occurred while loading this page."}
        </p>
        {error?.digest && (
          <p className="mt-2 font-mono text-[10px] text-black/35 dark:text-white/35">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 dark:bg-white dark:text-black"
          >
            Try again
          </button>
          <Link
            href={backHref}
            className="rounded-xl border border-black/[0.1] px-5 py-2.5 text-xs font-semibold transition hover:bg-black/[0.04] dark:border-white/[0.1] dark:hover:bg-white/[0.05]"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </main>
  );
}

/**
 * Shared loading view used across Next.js route segments.
 */
export function RouteLoadingView({ label = "Loading..." }: { label?: string }) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f7f5] text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-black/20 border-t-black dark:border-white/20 dark:border-t-white" />
        <p className="mt-4 text-xs font-medium text-black/50 dark:text-white/50">{label}</p>
      </div>
    </main>
  );
}
