import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { DAILY_MOCK_LIMIT } from "@/lib/constants";
import { expireStaleSessions, getStartOfTodayIST } from "@/lib/time";
import { SQL_CHALLENGES } from "@/lib/sql-catalog";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await expireStaleSessions(user.id);
  const startOfDay = getStartOfTodayIST();

  const [subjects, usedToday, recentSession, sqlSolvedCount] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        topics: {
          orderBy: { orderIndex: "asc" },
          include: { progress: { where: { userId: user.id } } },
        },
      },
    }),
    prisma.mockSession.count({
      where: { userId: user.id, isSample: false, startedAt: { gte: startOfDay } },
    }),
    prisma.mockSession.findFirst({
      where: { userId: user.id, status: { not: "ACTIVE" }, totalScore: { gt: 0 } },
      orderBy: { startedAt: "desc" },
      include: {
        subject: true,
        turns: { include: { score: true } },
      },
    }),
    prisma.sqlChallengeProgress.count({
      where: { userId: user.id },
    }),
  ]);

  const continueSubject =
    subjects.find((s) => s.topics.some((t) => !t.progress[0]?.completed)) || subjects[0];
  const readCount = continueSubject.topics.filter((t) => t.progress[0]?.completed).length;
  const nextTopic =
    continueSubject.topics.find((t) => !t.progress[0]?.completed) || continueSubject.topics[0];
  const continuePct = Math.round((readCount / Math.max(1, continueSubject.topics.length)) * 100);

  const recentScores = recentSession?.turns
    .map((t) => t.score)
    .filter((s): s is NonNullable<typeof s> => Boolean(s && s.status === "SCORED"));
  const recentAvg =
    recentScores && recentScores.length > 0
      ? {
          cor: Math.round(recentScores.reduce((a, b) => a + b.correctness, 0) / recentScores.length),
          dep: Math.round(recentScores.reduce((a, b) => a + b.depth, 0) / recentScores.length),
          rel: Math.round(recentScores.reduce((a, b) => a + b.relevance, 0) / recentScores.length),
          cla: Math.round(recentScores.reduce((a, b) => a + b.clarity, 0) / recentScores.length),
        }
      : null;

  const nameParts = user.name.trim().split(/\s+/);
  const firstName =
    /^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)$/i.test(nameParts[0] || "") && nameParts[1]
      ? `${nameParts[0]} ${nameParts[1]}`
      : nameParts[0] || user.name;

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />

      <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-10 md:py-14 flex flex-col gap-12 animate-enter">
        {/* Editorial Greeting & Quiet Hairline Ledger */}
        <div className="flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h1 className="font-editorial text-[38px] md:text-[48px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Welcome back, <span className="italic text-[#113D2E]">{firstName}.</span>
            </h1>
            <span className="font-mono text-[12px] text-[#4C544F] tabular-nums">
              {recentSession?.isSample ? "SAMPLE DATA · " : ""}
              {usedToday} OF {DAILY_MOCK_LIMIT} MOCKS USED TODAY
            </span>
          </div>

          <div className="border-t border-b border-[#141916]/[0.12] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#141916]/[0.12]">
            <div className="py-5 lg:pr-6 flex flex-col gap-0.5">
              <span className="font-mono text-[11px] text-[#4C544F]">CURRENT SUBJECT</span>
              <span className="font-editorial text-[26px] text-[#141916] leading-snug">
                {continueSubject.name}
              </span>
              <span className="text-[12px] text-[#4C544F] tabular-nums">
                {readCount} of {continueSubject.topics.length} guides completed
              </span>
            </div>

            <div className="py-5 lg:px-6 flex flex-col gap-0.5">
              <span className="font-mono text-[11px] text-[#4C544F]">LATEST CALIBRATION</span>
              <span className="font-editorial text-[26px] text-[#113D2E] leading-snug tabular-nums">
                {recentSession ? `${recentSession.totalScore ?? 0} / 100` : "No rounds yet"}
              </span>
              <span className="text-[12px] text-[#4C544F]">
                {recentSession ? `${recentSession.subject.name} · ${recentSession.durationMin} min` : "Run your first mock"}
              </span>
            </div>

            <div className="py-5 lg:px-6 flex flex-col gap-0.5">
              <span className="font-mono text-[11px] text-[#4C544F]">SQL STUDIO</span>
              <span className="font-editorial text-[26px] text-[#141916] leading-snug tabular-nums">
                {sqlSolvedCount} / {SQL_CHALLENGES.length}
              </span>
              <span className="text-[12px] text-[#4C544F]">Challenges solved &amp; saved</span>
            </div>

            <div className="py-5 lg:pl-6 flex flex-col gap-0.5">
              <span className="font-mono text-[11px] text-[#4C544F]">DAILY MOCK QUOTA</span>
              <span className="font-editorial text-[26px] text-[#141916] leading-snug tabular-nums">
                {DAILY_MOCK_LIMIT - usedToday} remaining
              </span>
              <span className="text-[12px] text-[#4C544F]">Resets 12:00 AM IST</span>
            </div>
          </div>
        </div>

        {/* Main Asymmetric 12-Col Editorial Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 Cols: Today's Study Checklist + Continue Reading */}
          <div className="lg:col-span-7 flex flex-col gap-10">
            <section className="flex flex-col gap-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial text-[28px] leading-tight text-[#141916]">
                  Today&apos;s rehearsal plan
                </h2>
                <span className="font-mono text-[12px] text-[#113D2E] tabular-nums">
                  {readCount > 0 ? "1 of 3 complete" : "0 of 3 complete"}
                </span>
              </div>

              <div className="border-t border-b border-[#141916]/[0.14] divide-y divide-[#141916]/[0.12]">
                <Link
                  href={`/prepare/${continueSubject.slug}?topic=1`}
                  className="group py-4 px-2 -mx-2 rounded-md hover:bg-[#ECE9E1]/60 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-5 h-5 rounded bg-[#113D2E] text-[#F5F3EE] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[15px] text-[#4C544F]">
                      Read {continueSubject.name}: {continueSubject.topics[0]?.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#113D2E] shrink-0">DONE</span>
                </Link>

                <Link
                  href={`/practice?subject=${continueSubject.slug}`}
                  className="group py-4 px-2 -mx-2 rounded-md hover:bg-[#ECE9E1]/60 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-5 h-5 rounded border-[1.5px] border-[#113D2E] shrink-0" />
                    <span className="text-[15px] font-medium text-[#141916]">
                      Practise 2 untimed {continueSubject.name} prompts ({nextTopic?.title})
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#113D2E] transition-transform group-hover:translate-x-0.5 shrink-0" />
                </Link>

                <Link
                  href={`/mock?subject=${continueSubject.slug}`}
                  className="group py-4 px-2 -mx-2 rounded-md hover:bg-[#ECE9E1]/60 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-5 h-5 rounded border-[1.5px] border-[#141916]/30 shrink-0" />
                    <span className="text-[15px] text-[#141916]">
                      Run a 15-min timed {continueSubject.name} mock interview
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#4C544F] transition-transform group-hover:translate-x-0.5 shrink-0" />
                </Link>
              </div>
            </section>

            {/* Continue Learning Editorial Plate */}
            <section className="p-7 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#4C544F]">
                <span>CONTINUE READING · {continueSubject.name.toUpperCase()}</span>
                <span className="text-[#113D2E] font-semibold tabular-nums">{continuePct}% COMPLETE</span>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="font-editorial text-[26px] leading-snug text-[#141916]">
                  {nextTopic?.title}
                </h3>
                <p className="text-[15px] leading-[1.68] text-[#4C544F]">{nextTopic?.summary}</p>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#ECE9E1] overflow-hidden">
                <div className="h-full bg-[#113D2E]" style={{ width: `${continuePct}%` }} />
              </div>
              <div>
                <Link
                  href={`/prepare/${continueSubject.slug}?topic=${nextTopic?.orderIndex ?? 1}`}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline"
                >
                  <span>Continue {continueSubject.name} guide</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </section>

            {/* Studio Launchers Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Link
                href="/sql-lab"
                className="group p-6 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] hover:border-[#113D2E]/40 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#113D2E] font-semibold">SQL STUDIO</span>
                    <span className="text-[#4C544F] tabular-nums">
                      {sqlSolvedCount} / {SQL_CHALLENGES.length} SOLVED
                    </span>
                  </div>
                  <span className="font-editorial text-[22px] text-[#141916] leading-snug">
                    Live SQLite &amp; Query-Plan Lab ({SQL_CHALLENGES.length} challenges)
                  </span>
                  <span className="text-[13px] text-[#4C544F] leading-relaxed">
                    Execute real JOINs, window functions, and SARGable B-Tree index optimizations.
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#113D2E]">
                  <span>Open SQL Studio</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>

              <Link
                href="/prepare/cheatsheets"
                className="group p-6 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] hover:border-[#113D2E]/40 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#9E5316] font-semibold">PRINTABLE PDF</span>
                    <span className="text-[#4C544F]">6 SUBJECTS</span>
                  </div>
                  <span className="font-editorial text-[22px] text-[#141916] leading-snug">
                    Night-Before Placement Cheat Sheets
                  </span>
                  <span className="text-[13px] text-[#4C544F] leading-relaxed">
                    ACID isolation matrices, Big-O tables, HTTP status codes, and rapid-fire traps.
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#113D2E]">
                  <span>Open Cheat Sheets</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </div>
          </div>

          {/* Right 5 Cols: Deep Botanical Mock Launcher + Recent Calibration Report */}
          <div className="lg:col-span-5 flex flex-col gap-7">
            <section className="p-8 rounded-2xl editorial-evergreen-card text-[#F5F3EE] flex flex-col justify-between gap-7">
              {/* Subtle etched architectural calibration arcs in top-right corner */}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 220"
                fill="none"
                className="pointer-events-none select-none absolute -top-10 -right-10 w-[210px] h-[210px] opacity-[0.14]"
              >
                <circle cx="150" cy="70" r="46" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="150" cy="70" r="76" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="150" cy="70" r="106" stroke="#D5E6DF" strokeWidth="1" />
                <line x1="150" y1="0" x2="150" y2="200" stroke="#D5E6DF" strokeWidth="0.8" />
                <line x1="40" y1="70" x2="220" y2="70" stroke="#D5E6DF" strokeWidth="0.8" />
                <circle cx="150" cy="70" r="4" fill="#D48A3B" />
              </svg>

              <div className="relative z-10 flex flex-col gap-3.5">
                <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-medium tracking-[0.08em] text-[#B6D3C7]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D48A3B]" />
                  <span>TIMED INTERVIEW STUDIO</span>
                </div>
                <h2 className="font-editorial text-[34px] leading-[1.08] tracking-[-0.025em] text-[#FAF8F4]">
                  Start a timed <span className="italic text-[#CFE6DC]">technical round.</span>
                </h2>
                <p className="text-[14.5px] leading-[1.68] text-[#CFE2DA] max-w-[36ch]">
                  Rehearse across five adaptive turns with live speaking telemetry, or defend projects straight from your PDF resume.
                </p>
              </div>

              {/* Crisp Hairline Spec Ledger */}
              <div className="relative z-10 grid grid-cols-3 border-y border-white/[0.12] divide-x divide-white/[0.12] py-3.5">
                <div className="pr-3 flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-[#9BBFB1]">FORMAT</span>
                  <span className="text-[13px] font-medium text-[#FAF8F4]">5 adaptive turns</span>
                </div>
                <div className="px-3 flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-[#9BBFB1]">INPUT</span>
                  <span className="text-[13px] font-medium text-[#FAF8F4]">Voice or text</span>
                </div>
                <div className="pl-3 flex flex-col gap-0.5">
                  <span className="font-mono text-[10px] text-[#9BBFB1]">SCORING</span>
                  <span className="text-[13px] font-medium text-[#FAF8F4]">4-axis rubric</span>
                </div>
              </div>

              {/* Balanced Proportional Action Pills */}
              <div className="relative z-10 flex flex-wrap items-center gap-3">
                <Link
                  href="/mock"
                  className="btn-editorial-light group pl-5 pr-4 py-2.5 rounded-full text-[14px] font-medium inline-flex items-center gap-2.5 whitespace-nowrap"
                >
                  <span>Configure mock round</span>
                  <span className="w-5 h-5 rounded-full bg-[#113D2E]/12 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
                <Link
                  href="/mock?style=RESUME_GRILL"
                  className="btn-editorial-ghost-light px-4 py-2.5 rounded-full text-[13.5px] font-medium whitespace-nowrap"
                >
                  Resume grill
                </Link>
              </div>
            </section>

            <section className="p-7 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col gap-6">
              {recentSession ? (
                <>
                  <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#141916]/[0.1]">
                    <span className="font-mono text-[11px] text-[#4C544F]">
                      RECENT REPORT {recentSession.isSample ? "(SAMPLE)" : ""}
                    </span>
                    <span className="font-mono text-[11px] text-[#4C544F]">
                      {recentSession.subject.name} · {recentSession.durationMin}m
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5">
                    <span className="font-editorial text-[54px] leading-none text-[#113D2E] tabular-nums">
                      {recentSession.totalScore ?? 0}
                    </span>
                    <span className="font-mono text-[15px] text-[#4C544F]">/ 100</span>
                  </div>

                  {recentAvg ? (
                    <div className="border-t border-[#141916]/[0.1] divide-y divide-[#141916]/[0.08] text-[14px]">
                      {[
                        { label: "Correctness (40%)", val: recentAvg.cor },
                        { label: "Depth (25%)", val: recentAvg.dep },
                        { label: "Relevance (20%)", val: recentAvg.rel },
                        { label: "Clarity (15%)", val: recentAvg.cla },
                      ].map((ax) => (
                        <div key={ax.label} className="py-2.5 flex items-center justify-between">
                          <span className="text-[#4C544F]">{ax.label}</span>
                          <span className="font-mono font-semibold text-[#141916] tabular-nums">
                            {ax.val} / 5
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <Link
                    href={`/reports/${recentSession.id}`}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline w-fit"
                  >
                    <span>Open full debrief report</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#4C544F]">RECENT REPORT</span>
                    <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                      <circle cx="18" cy="18" r="14" stroke="#141916" strokeOpacity="0.14" strokeWidth="1" />
                      <circle cx="18" cy="18" r="7.5" stroke="#113D2E" strokeOpacity="0.45" strokeWidth="1" />
                      <circle cx="18" cy="18" r="2" fill="#C27A34" />
                    </svg>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="font-editorial text-[22px] text-[#141916] leading-snug">
                      No scored round yet
                    </div>
                    <p className="text-[14px] leading-relaxed text-[#4C544F]">
                      Complete your first timed mock interview to unlock your calibrated 4-axis rubric breakdown here.
                    </p>
                  </div>
                  <Link
                    href="/mock"
                    className="group inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline w-fit"
                  >
                    <span>Start first mock</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
