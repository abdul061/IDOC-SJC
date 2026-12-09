import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f5] px-6 text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
      <div className="w-full max-w-md rounded-3xl border border-black/[0.08] bg-white p-8 text-center shadow-sm dark:border-white/[0.08] dark:bg-[#151619]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/35 dark:text-white/35">
          404
        </p>
        <h1 className="mt-2 text-xl font-bold">Page not found</h1>
        <p className="mt-2 text-xs leading-5 text-black/50 dark:text-white/50">
          The page or resource you requested does not exist or has moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 dark:bg-white dark:text-black"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
