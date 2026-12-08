import { getStudentSubjectDetails } from "@/services/studentSubject.service";

export function generateStaticParams() {
  return [];
}

export default async function StudentSubjectPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  const data = await getStudentSubjectDetails(subjectId);
  const subject = data.subject;
  const syllabus = data.syllabus;
  const units = syllabus?.units || [];
  const currentUnit = units[0] || null;
  const topics = currentUnit?.subtopics || currentUnit?.topics || currentUnit?.contents || [];
  const currentTopic = topics[0];

  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">
      <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-6 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">
        <div className="flex items-center gap-4">
          <a href="/student" className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white">
            ←
          </a>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/35">{subject.semester}</p>
            <p className="text-sm font-semibold">{subject.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs font-medium sm:block">Search ⌘K</button>
          <button className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white">♧</button>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">A</div>
        </div>
      </header>
      <div className="mx-auto max-w-[1250px] px-6 py-10 md:px-10">
        <section className="relative overflow-hidden rounded-[28px] bg-[#17181c] p-7 text-white md:p-10">
          <div className="relative">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <div className="mb-5 flex items-center gap-2">
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-medium">{subject.code}</span>
                  <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] text-emerald-300">Current</span>
                </div>
                <h1 className="text-4xl font-bold tracking-[-0.05em] md:text-5xl">{subject.name}</h1>
                <p className="mt-3 max-w-lg text-sm leading-6 text-white/45">Algorithms, data organization and problem-solving techniques.</p>
              </div>
            </div>
          </div>
        </section>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_330px]">
          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">
            <h2 className="text-sm font-semibold mb-4">Your learning path</h2>
            <div className="mt-8 overflow-x-auto pb-2">
              <div className="flex min-w-[650px] gap-2">
                {units.map((unit: any) => (
                  <button
                    key={unit.number}
                    type="button"
                    className="relative rounded-xl px-5 py-2.5 text-xs font-semibold transition-all duration-200 border border-black/[0.06] bg-black/[0.025] text-black/50 hover:border-black/[0.12] hover:bg-black/[0.06] hover:text-black dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-white/50 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.06] dark:hover:text-white"
                  >
                    {String(unit.number).padStart(2, "0")} Unit {unit.number}
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">
            <h2 className="text-sm font-semibold mb-4">Topics to learn</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {topics.map((topic: any, index: number) => {
                const topicName = typeof topic === "string" ? topic : topic.title || topic.name || topic.topic || `Topic ${index + 1}`;
                return (
                  <button
                    key={topic._id || topic.id || `${currentUnit?.number}-${index}`}
                    type="button"
                    className="group relative overflow-hidden rounded-2xl border border-black/[0.07] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.14] hover:shadow-lg hover:shadow-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/[0.15]"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-black">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                    </div>
                    <div className="mt-5">
                      <p className="text-sm font-semibold leading-5 tracking-tight">{topicName}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
