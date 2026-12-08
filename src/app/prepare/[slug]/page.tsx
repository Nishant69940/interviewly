import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { TopicCompleteButton } from "@/components/TopicCompleteButton";
import { getTopicGuide } from "@/lib/study-guides";

export default async function SubjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { slug } = await params;
  const { topic: topicParam } = await searchParams;

  const subject = await prisma.subject.findUnique({
    where: { slug },
    include: {
      topics: {
        orderBy: { orderIndex: "asc" },
        include: {
          progress: { where: { userId: user.id } },
        },
      },
    },
  });

  if (!subject) notFound();

  const activeTopic =
    subject.topics.find((t) => t.id === topicParam || String(t.orderIndex) === topicParam) ||
    subject.topics[0];

  if (!activeTopic) notFound();

  const isCompleted = Boolean(activeTopic.progress[0]?.completed);
  const guide = getTopicGuide(subject.slug, activeTopic.orderIndex);
  const activeIdx = subject.topics.findIndex((t) => t.id === activeTopic.id);
  const prevTopic = activeIdx > 0 ? subject.topics[activeIdx - 1] : null;
  const nextTopic = activeIdx < subject.topics.length - 1 ? subject.topics[activeIdx + 1] : null;

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-10 md:py-12 flex flex-col lg:flex-row gap-10 lg:gap-12 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-[320px] shrink-0 flex flex-col gap-4 lg:sticky lg:top-[96px]">
          <Link
            href="/prepare"
            className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#4C544F] hover:text-[#113D2E]"
          >
            ← PREPARE / {subject.name.toUpperCase()}
          </Link>
          <div className="border-t border-[#141916]/[0.14] flex flex-col">
            {subject.topics.map((t) => {
              const selected = t.id === activeTopic.id;
              const done = Boolean(t.progress[0]?.completed);
              return (
                <Link
                  key={t.id}
                  href={`/prepare/${subject.slug}?topic=${t.orderIndex}`}
                  className={`px-4 py-3.5 border-b border-[#141916]/[0.1] text-[14px] flex items-center justify-between gap-2 transition-colors ${
                    selected
                      ? "bg-[#E4EEE9] border-l-[3px] border-l-[#113D2E] font-semibold text-[#113D2E]"
                      : "text-[#4C544F] hover:bg-[#ECE9E1]/65 hover:text-[#141916]"
                  }`}
                >
                  <span>
                    <span className="font-mono text-[12px] mr-1.5 tabular-nums">0{t.orderIndex}</span>
                    {t.title}
                  </span>
                  {done ? <span className="font-mono text-[12px] font-bold text-[#113D2E]">✓</span> : null}
                </Link>
              );
            })}
          </div>

          <Link
            href={`/prepare/cheatsheets?subject=${subject.slug}`}
            className="choice-card p-4 rounded-xl flex flex-col gap-1"
          >
            <span className="font-mono text-[10.5px] font-semibold text-[#113D2E]">
              QUICK REFERENCE
            </span>
            <span className="text-[14px] font-semibold text-[#141916]">
              Open {subject.name} Cheat Sheet →
            </span>
          </Link>
        </aside>

        {/* Main Deep Study Guide */}
        <article className="flex-1 w-full max-w-[860px] flex flex-col gap-8 animate-enter">
          <div className="flex flex-col gap-5 pb-6 border-b border-[#141916]/[0.12]">
            <div className="flex flex-col gap-2">
              <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E]">
                {subject.name.toUpperCase()} · TOPIC 0{activeTopic.orderIndex} OF 0{subject.topics.length}
              </div>
              <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
                {activeTopic.title}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <TopicCompleteButton topicId={activeTopic.id} initialCompleted={isCompleted} />
              <Link
                href={`/practice?subject=${subject.slug}`}
                className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                Drill {subject.name} questions
              </Link>
              <Link
                href={`/mock?subject=${subject.slug}`}
                className="btn-editorial-primary px-5 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                Start {subject.name} mock →
              </Link>
            </div>
          </div>

          {/* 1. Core Summary */}
          <section className="flex flex-col gap-2.5">
            <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#4C544F]">
              CORE CONCEPT SUMMARY
            </h2>
            <p className="text-[16px] leading-[1.75] text-[#141916]">{activeTopic.summary}</p>
          </section>

          {/* 2. Under the Hood Deep Dive */}
          {guide ? (
            <section className="p-6 md:p-7 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-3.5">
              <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                UNDER THE HOOD · HOW IT ACTUALLY WORKS
              </h2>
              <ul className="flex flex-col gap-3">
                {guide.underTheHood.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[15px] leading-[1.7] text-[#141916]">
                    <span className="font-mono text-[12px] font-semibold text-[#113D2E] mt-1 shrink-0">
                      0{idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* 3. Side-by-Side Comparison Matrix */}
          {guide?.comparisonTable ? (
            <section className="border border-[#141916]/[0.12] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#ECE9E1]/60 border-b border-[#141916]/[0.12] flex items-center justify-between gap-2">
                <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#141916]">
                  COMPARISON MATRIX · {guide.comparisonTable.title.toUpperCase()}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[560px]">
                  <thead>
                    <tr className="border-b border-[#141916]/[0.12] bg-[#FCFBFA] font-mono text-[11px] font-semibold text-[#4C544F]">
                      {guide.comparisonTable.headers.map((h) => (
                        <th key={h} className="py-3 px-4 uppercase">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-[14px]">
                    {guide.comparisonTable.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-[#141916]/[0.09] last:border-b-0">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-3 px-4 leading-relaxed ${
                              cIdx === 0 ? "font-semibold text-[#141916] whitespace-nowrap" : "text-[#4C544F]"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {/* 4. Concrete Code / SQL / Execution Trace */}
          {guide?.codeOrTrace ? (
            <section className="rounded-xl overflow-hidden border border-[#1E2924] bg-[#111614]">
              <div className="px-5 py-3 bg-[#1A221E] border-b border-[#2A3530] flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold text-[#E5F0EB]">
                  {guide.codeOrTrace.title}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#113D2E] text-white font-semibold">
                  {guide.codeOrTrace.lang}
                </span>
              </div>
              <pre className="p-5 overflow-x-auto font-mono text-[13px] leading-[1.68] text-[#E7F0EC]">
                <code>{guide.codeOrTrace.code}</code>
              </pre>
            </section>
          ) : null}

          {/* 5. Worked Example & Common Mistake */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="p-6 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-2.5">
              <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                WORKED EXAMPLE
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#141916]">{activeTopic.workedExample}</p>
            </section>

            <section className="p-6 rounded-xl bg-[#F8F1E7] border border-[#D97706] flex flex-col gap-2.5">
              <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#9E5316]">
                COMMON MISTAKE IN INTERVIEWS
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#141916]">{activeTopic.commonMistake}</p>
            </section>
          </div>

          {/* 6. Tricky Interviewer Follow-Up Questions (Think-First Expandable) */}
          {guide?.followUps && guide.followUps.length > 0 ? (
            <section className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                  TRICKY INTERVIEWER FOLLOW-UPS (CLICK TO CHECK YOUR ANSWER)
                </h2>
              </div>
              <div className="flex flex-col gap-3">
                {guide.followUps.map((fu, i) => (
                  <details
                    key={i}
                    className="group rounded-xl border border-[#141916]/[0.12] bg-white open:border-[#113D2E] open:bg-[#FCFBFA] transition-colors"
                  >
                    <summary className="px-5 py-4 cursor-pointer list-none flex items-center justify-between gap-4 font-semibold text-[15px] text-[#141916]">
                      <span>
                        <span className="font-mono text-[12px] text-[#113D2E] mr-2">Q{i + 1}.</span>
                        {fu.question}
                      </span>
                      <span className="font-mono text-[12px] text-[#4C544F] shrink-0 group-open:hidden">
                        Show answer ↓
                      </span>
                      <span className="font-mono text-[12px] text-[#113D2E] shrink-0 hidden group-open:inline">
                        Hide ↑
                      </span>
                    </summary>
                    <div className="px-5 pb-5 pt-2 border-t border-[#141916]/[0.09] text-[15px] leading-[1.7] text-[#4C544F]">
                      {fu.answer}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {/* Previous / Next Topic Footer */}
          <div className="pt-6 border-t border-[#141916]/[0.12] flex flex-wrap items-center justify-between gap-4">
            {prevTopic ? (
              <Link
                href={`/prepare/${subject.slug}?topic=${prevTopic.orderIndex}`}
                className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                ← 0{prevTopic.orderIndex}. {prevTopic.title}
              </Link>
            ) : (
              <div />
            )}
            {nextTopic ? (
              <Link
                href={`/prepare/${subject.slug}?topic=${nextTopic.orderIndex}`}
                className="btn-editorial-primary px-5 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                Next: 0{nextTopic.orderIndex}. {nextTopic.title} →
              </Link>
            ) : (
              <Link
                href={`/mock?subject=${subject.slug}`}
                className="btn-editorial-primary px-6 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                Finished {subject.name} · Take Timed Mock →
              </Link>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
