"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f7f7f5] px-6 text-[#17181c]">
        <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold">Application error</h1>
          <p className="mt-2 text-xs leading-5 text-black/55">
            {error?.message || "A critical error occurred while rendering this page."}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
