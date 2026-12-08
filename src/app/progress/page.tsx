import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { SkillRadarChart } from "@/components/SkillRadarChart";
import { ScoreTrendChart } from "@/components/ScoreTrendChart";
import { PrintButton } from "@/components/PrintButton";
import { expireStaleSessions } from "@/lib/time";
import { SQL_CHALLENGES } from "@/lib/sql-catalog";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatEditorialDate(date: Date, withYear = false): string {
  // Deterministic IST (+05:30) formatting avoids Node vs browser Intl hydration mismatches
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const mmm = SHORT_MONTHS[ist.getUTCMonth()] || "Jan";
  return withYear ? `${dd} ${mmm} ${ist.getUTCFullYear()}` : `${dd} ${mmm}`;
}

export default async function ProgressPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await expireStaleSessions(user.id);

  const [subjects, sessions, sqlSolvedCount] = await Promise.all([
    prisma.subject.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.mockSession.findMany({
      where: { userId: user.id, status: { not: "ACTIVE" } },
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

  const subjectBreakdown = subjects.map((sub) => {
    const subSessions = sessions.filter((s) => s.subjectId === sub.id && s.totalScore !== null);
    const avgScore =
      subSessions.length > 0
        ? Math.round(subSessions.reduce((acc, s) => acc + (s.totalScore ?? 0), 0) / subSessions.length)
        : null;
    return {
      slug: sub.slug,
      name: sub.name,
      attempts: subSessions.length,
      avgScore,
    };
  });

  const chronological = [...sessions].reverse().slice(-6);
  const allScores = sessions.flatMap((s) =>
    s.turns
      .map((t) => ({ topic: t.topicTitle, subjectName: s.subject.name, subjectSlug: s.subject.slug, score: t.score }))
      .filter((x): x is typeof x & { score: NonNullable<typeof x.score> } => Boolean(x.score && x.score.status === "SCORED"))
  );

  const avg = (key: "correctness" | "depth" | "relevance" | "clarity") =>
    allScores.length > 0
      ? (allScores.reduce((acc, x) => acc + x.score[key], 0) / allScores.length).toFixed(1)
      : "0.0";

  const weakTopics = [...allScores]
    .sort((a, b) => a.score.weightedTotal - b.score.weightedTotal)
    .slice(0, 3);

  const hasSample = sessions.some((s) => s.isSample);

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12 flex flex-col gap-8">
        {/* Print-Only Editorial Masthead */}
        <div className="hidden print:flex items-baseline justify-between pb-4 border-b border-[#141916]/25">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#113D2E] uppercase">
              INTERVIEWLY · PLACEMENT READINESS SUMMARY
            </div>
            <div className="font-editorial text-[22px] text-[#141916] mt-0.5">
              {user.name} · {sessions.length} Mock{sessions.length === 1 ? "" : "s"} · SQL Lab {sqlSolvedCount}/{SQL_CHALLENGES.length}
            </div>
          </div>
          <div className="font-mono text-[10px] text-[#4C544F] text-right">
            Practice feedback, not a hiring prediction.
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#113D2E]">
              PROGRESS · {user.name.toUpperCase()}
            </div>
            <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Score trend &amp; weak topics
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/sql-lab"
              className="chip-editorial font-mono px-4 py-2 text-[11.5px] font-semibold w-fit"
            >
              SQL LAB · {sqlSolvedCount} / {SQL_CHALLENGES.length} SOLVED
            </Link>
            <div className="font-mono px-4 py-2 rounded-full bg-[#E4EEE9] border border-[#113D2E]/15 text-[11.5px] font-semibold text-[#113D2E] w-fit">
              {hasSample ? "SAMPLE DATA · " : ""}
              {sessions.length} ATTEMPT{sessions.length === 1 ? "" : "S"}
            </div>
            <PrintButton label="Print / Export PDF" />
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="p-12 rounded-2xl border border-[#141916]/[0.12] bg-[#FCFBFA] flex flex-col items-start gap-4">
            <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="opacity-85">
              <circle cx="22" cy="22" r="18" stroke="#141916" strokeOpacity="0.16" strokeWidth="1" />
              <circle cx="22" cy="22" r="10" stroke="#113D2E" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="22" y1="2" x2="22" y2="42" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
              <line x1="2" y1="22" x2="42" y2="22" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
              <circle cx="22" cy="22" r="2.5" fill="#C27A34" />
            </svg>
            <div className="font-editorial text-[26px] text-[#141916]">No mock interviews yet</div>
            <p className="text-[14px] text-[#4C544F] max-w-[48ch]">
              Complete your first timed mock interview to unlock your spline score trend, 7-axis mastery radar, and weak topic guidance.
            </p>
            <Link
              href="/mock"
              className="btn-editorial-primary px-6 py-3 rounded-full text-[14px] font-medium"
            >
              Start your first mock →
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col lg:flex-row gap-7 items-stretch print:break-inside-avoid">
              {/* Precision Editorial SVG Score Trend Chart */}
              <ScoreTrendChart
                points={chronological.map((s) => ({
                  id: s.id,
                  score: s.totalScore ?? 0,
                  subjectLabel: s.subject.slug.toUpperCase(),
                  dateLabel: formatEditorialDate(s.startedAt, false),
                }))}
              />

              {/* Rubric Averages & Weak Topics */}
              <div className="w-full lg:w-[480px] shrink-0 flex flex-col gap-5">
                <section className="p-6 rounded-xl border border-[#141916]/[0.12] bg-white flex flex-col gap-3 text-[14px]">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#4C544F]">
                    RUBRIC AVERAGES (OUT OF 5)
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#141916]">Correctness (40%)</span>
                    <span className="font-mono font-semibold text-[#113D2E]">{avg("correctness")} / 5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#141916]">Depth (25%)</span>
                    <span className="font-mono font-semibold text-[#9E5316]">{avg("depth")} / 5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#141916]">Relevance (20%)</span>
                    <span className="font-mono font-semibold text-[#113D2E]">{avg("relevance")} / 5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#141916]">Clarity (15%)</span>
                    <span className="font-mono font-semibold text-[#141916]">{avg("clarity")} / 5</span>
                  </div>
                </section>

                <section className="p-6 rounded-xl bg-[#F8F1E7] border border-[#F59E0B] flex flex-col gap-3">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#9E5316]">
                    WEAK TOPICS TO REVISE
                  </div>
                  {weakTopics.map((w, i) => (
                    <Link
                      key={i}
                      href={`/prepare/${w.subjectSlug}`}
                      className="flex items-center justify-between gap-2 text-[14px] text-[#141916] hover:text-[#113D2E] group"
                    >
                      <span className="group-hover:underline">
                        {i + 1}. {w.subjectName} · {w.topic}{" "}
                        <span className="font-mono text-[13px] text-[#9E5316]">({w.score.weightedTotal}/100)</span>
                      </span>
                      <span className="text-[13px] font-semibold text-[#9E5316] group-hover:text-[#113D2E] shrink-0">
                        Revise →
                      </span>
                    </Link>
                  ))}
                </section>
              </div>
            </div>

            {/* 6-Axis Radar + Per-Subject Readiness Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch print:break-inside-avoid">
              <div className="lg:col-span-4 flex flex-col">
                <SkillRadarChart
                  axes={subjectBreakdown.map((sb) => ({
                    label: sb.name,
                    shortLabel:
                      sb.slug === "frontend"
                        ? "FE"
                        : sb.slug === "oops"
                        ? "OOPs"
                        : sb.slug.toUpperCase(),
                    score: sb.avgScore,
                    attempts: sb.attempts,
                  }))}
                />
              </div>

              <section className="lg:col-span-8 p-6 rounded-xl border border-[#141916]/[0.12] bg-white flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                    SUBJECT READINESS BREAKDOWN ({subjectBreakdown.length} INTERVIEW TRACKS)
                  </div>
                  <span className="text-[13px] text-[#4C544F]">
                    Average mock score per subject
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {subjectBreakdown.map((sb) => (
                    <div
                      key={sb.slug}
                      className="p-4 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[#141916]">{sb.name}</span>
                        {sb.avgScore !== null ? (
                          <span
                            className={`font-mono text-[14px] font-semibold ${
                              sb.avgScore >= 75
                                ? "text-[#113D2E]"
                                : sb.avgScore < 65
                                ? "text-[#9E5316]"
                                : "text-[#141916]"
                            }`}
                          >
                            {sb.avgScore} / 100
                          </span>
                        ) : (
                          <span className="font-mono text-[12px] text-[#4C544F]">Not attempted</span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#DCE3DF] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            sb.avgScore === null
                              ? "bg-transparent"
                              : sb.avgScore >= 75
                              ? "bg-[#113D2E]"
                              : sb.avgScore < 65
                              ? "bg-[#B45309]"
                              : "bg-[#111614]"
                          }`}
                          style={{ width: `${sb.avgScore ?? 0}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[12px] text-[#4C544F]">
                        <span className="font-mono">
                          {sb.attempts} mock{sb.attempts === 1 ? "" : "s"}
                        </span>
                        <Link
                          href={sb.attempts === 0 ? `/mock?subject=${sb.slug}` : `/prepare/${sb.slug}`}
                          className="font-semibold text-[#113D2E] hover:underline"
                        >
                          {sb.attempts === 0 ? "Start mock →" : "Revise notes →"}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Attempt History Table */}
            <section className="border border-[#141916]/[0.12] rounded-xl overflow-x-auto print:break-inside-avoid">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#ECE9E1]/65 border-b border-[#141916]/[0.12] font-mono text-[12px] font-semibold text-[#4C544F]">
                    <th className="py-3.5 px-5">DATE</th>
                    <th className="py-3.5 px-5">SUBJECT</th>
                    <th className="py-3.5 px-5">ROLE &amp; DURATION</th>
                    <th className="py-3.5 px-5">SCORE</th>
                    <th className="py-3.5 px-5 text-right no-print">ACTION</th>
                  </tr>
                </thead>
                <tbody className="text-[14px]">
                  {sessions.map((s) => (
                    <tr key={s.id} className="border-b border-[#141916]/[0.12] last:border-b-0">
                      <td className="py-4 px-5 font-mono text-[13px] text-[#4C544F] tabular-nums">
                        {formatEditorialDate(s.startedAt, true)}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#141916]">{s.subject.name}</td>
                      <td className="py-4 px-5 text-[#4C544F]">
                        {s.targetRole} · {s.durationMin} min · {s.difficulty}
                      </td>
                      <td
                        className={`py-4 px-5 font-mono font-semibold whitespace-nowrap ${
                          (s.totalScore ?? 0) >= 75
                            ? "text-[#113D2E]"
                            : (s.totalScore ?? 0) < 65
                            ? "text-[#9E5316]"
                            : "text-[#141916]"
                        }`}
                      >
                        {s.totalScore ?? 0} / 100
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap no-print">
                        <Link
                          href={`/reports/${s.id}`}
                          className="text-[14px] font-semibold text-[#113D2E] hover:underline"
                        >
                          Open report →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
