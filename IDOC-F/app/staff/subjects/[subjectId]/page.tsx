export function generateStaticParams() {
  return [];
}

export default async function SubjectWorkspacePage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#111216] dark:bg-[#0c0d0f] dark:text-white px-6 py-8">
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f7f7f5]/90 px-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">
        <div className="flex items-center gap-4">
          <a href="/staff/subjects" className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:bg-white dark:hover:text-black">
            ←
          </a>
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">Subject workspace</p>
            <h1 className="mt-1 text-sm font-semibold">Subject {subjectId}</h1>
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-xs font-bold text-white dark:bg-white dark:text-black">P</div>
      </header>
      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">
        <section className="rounded-[30px] border border-black/[0.06] bg-white p-8 dark:border-white/[0.06] dark:bg-[#151619] md:p-9">
          <h2 className="text-xl font-bold">Subject {subjectId}</h2>
          <p className="mt-3 text-sm text-black/35 dark:text-white/35">
            Subject workspace content loading...
          </p>
        </section>
      </div>
    </main>
  );
}
