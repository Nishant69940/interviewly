import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { ProfileForm } from "@/components/ProfileForm";
import { SQL_CHALLENGES } from "@/lib/sql-catalog";
import { DAILY_MOCK_LIMIT } from "@/lib/constants";
import { getStartOfTodayIST } from "@/lib/time";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const startOfDay = getStartOfTodayIST();

  const [
    totalTopics,
    topicsRead,
    totalQuestions,
    questionsMastered,
    sqlSolvedCount,
    completedSessions,
    usedToday,
  ] = await Promise.all([
    prisma.topic.count(),
    prisma.topicProgress.count({ where: { userId: user.id, completed: true } }),
    prisma.question.count(),
    prisma.questionProgress.count({ where: { userId: user.id, mastered: true } }),
    prisma.sqlChallengeProgress.count({ where: { userId: user.id } }),
    prisma.mockSession.findMany({
      where: { userId: user.id, status: { not: "ACTIVE" }, totalScore: { gt: 0 } },
      select: { totalScore: true },
    }),
    prisma.mockSession.count({
      where: { userId: user.id, isSample: false, startedAt: { gte: startOfDay } },
    }),
  ]);

  const avgScore =
    completedSessions.length > 0
      ? Math.round(
          completedSessions.reduce((acc, s) => acc + (s.totalScore ?? 0), 0) /
            completedSessions.length
        )
      : null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const roleLabel =
    user.role === "ADMIN"
      ? "Administrator · Faculty & Study Lead"
      : user.role === "RATER"
      ? "Independent Blind Rater"
      : "Student · Placement Studio";

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />

      <main className="max-w-[1280px] mx-auto px-5 md:px-14 py-10 md:py-14 flex flex-col gap-10 animate-enter">
        {/* Editorial Identity Header */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative w-16 h-16 rounded-full bg-[#113D2E] text-[#F5F3EE] font-editorial text-[24px] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-8px_rgba(17,61,46,0.4)]">
                <span>{initials || "IV"}</span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#F5F3EE] flex items-center justify-center"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C27A34]" />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#113D2E] uppercase">
                    {roleLabel}
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#E4EEE9] text-[#113D2E] font-semibold">
                    {user.role}
                  </span>
                </div>
                <h1 className="font-editorial text-[38px] md:text-[46px] leading-[1.05] tracking-[-0.025em] text-[#141916]">
                  {user.name}
                </h1>
                <span className="font-mono text-[13px] text-[#4C544F]">{user.email}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {user.role === "ADMIN" ? (
                <Link
                  href="/admin/study"
                  className="btn-editorial-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-medium"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#113D2E]" />
                  <span>Open Study Workbench</span>
                </Link>
              ) : null}
              <Link
                href="/mock?style=RESUME_GRILL"
                className="btn-editorial-primary group inline-flex items-center gap-2 pl-5 pr-4 py-2.5 rounded-full text-[13.5px] font-medium"
              >
                <span>Grill my resume</span>
                <span className="w-5 h-5 rounded-full bg-white/14 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </div>
          </div>

          {/* 4-Column Hairline Activity Ledger */}
          <div className="border-t border-b border-[#141916]/[0.12] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#141916]/[0.12]">
            <div className="py-5 lg:pr-6 flex flex-col gap-0.5">
              <span className="font-mono text-[10.5px] text-[#4C544F]">STUDY GUIDES</span>
              <span className="font-editorial text-[28px] text-[#141916] leading-snug tabular-nums">
                {topicsRead} / {totalTopics}
              </span>
              <span className="text-[12px] text-[#4C544F]">Core CS guides completed</span>
            </div>

            <div className="py-5 lg:px-6 flex flex-col gap-0.5">
              <span className="font-mono text-[10.5px] text-[#4C544F]">PRACTICE BANK</span>
              <span className="font-editorial text-[28px] text-[#141916] leading-snug tabular-nums">
                {questionsMastered} / {totalQuestions}
              </span>
              <span className="text-[12px] text-[#4C544F]">Curated Q&amp;As mastered</span>
            </div>

            <div className="py-5 lg:px-6 flex flex-col gap-0.5">
              <span className="font-mono text-[10.5px] text-[#4C544F]">SQL STUDIO</span>
              <span className="font-editorial text-[28px] text-[#113D2E] leading-snug tabular-nums">
                {sqlSolvedCount} / {SQL_CHALLENGES.length}
              </span>
              <span className="text-[12px] text-[#4C544F]">Query-plan labs solved</span>
            </div>

            <div className="py-5 lg:pl-6 flex flex-col gap-0.5">
              <span className="font-mono text-[10.5px] text-[#4C544F]">MOCK CALIBRATION</span>
              <span className="font-editorial text-[28px] text-[#141916] leading-snug tabular-nums">
                {avgScore !== null ? `${avgScore} / 100` : "No rounds"}
              </span>
              <span className="text-[12px] text-[#4C544F] tabular-nums">
                {completedSessions.length} scored · {DAILY_MOCK_LIMIT - usedToday} left today
              </span>
            </div>
          </div>
        </section>

        {/* Asymmetric 12-Col Settings Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 4 Cols: Editorial Account Rail */}
          <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-[96px]">
            <div className="p-7 rounded-2xl editorial-evergreen-card text-[#F5F3EE] flex flex-col gap-5">
              <svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                fill="none"
                className="pointer-events-none select-none absolute -top-10 -right-10 w-[190px] h-[190px] opacity-[0.14]"
              >
                <circle cx="140" cy="60" r="42" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="140" cy="60" r="70" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="140" cy="60" r="98" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="140" cy="60" r="3.5" fill="#D48A3B" />
              </svg>

              <div className="relative z-10 flex flex-col gap-2">
                <div className="inline-flex items-center gap-2 font-mono text-[10.5px] tracking-[0.08em] text-[#B6D3C7]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D48A3B]" />
                  <span>RESUME-POWERED INTERVIEWS</span>
                </div>
                <h2 className="font-editorial text-[26px] leading-[1.14] text-[#FAF8F4]">
                  Keep your resume <span className="italic text-[#CFE6DC]">calibrated once.</span>
                </h2>
                <p className="text-[13.5px] leading-[1.68] text-[#CFE2DA]">
                  Uploading a PDF or saving your project summary here automatically pre-fills Mock Setup and powers tailored architecture grilling.
                </p>
              </div>

              <div className="relative z-10 border-t border-white/[0.12] pt-4 flex flex-col gap-2 font-mono text-[11px] text-[#B6D3C7]">
                <div className="flex justify-between">
                  <span>ACCESS LEVEL</span>
                  <span className="text-[#FAF8F4] font-semibold">{user.role}</span>
                </div>
                <div className="flex justify-between">
                  <span>DAILY MOCK QUOTA</span>
                  <span className="text-[#FAF8F4] font-semibold tabular-nums">
                    {usedToday} / {DAILY_MOCK_LIMIT} used
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>SESSION AUTH</span>
                  <span className="text-[#FAF8F4] font-semibold">HttpOnly JWT</span>
                </div>
              </div>
            </div>

            <div className="px-1 flex flex-col gap-1.5 text-[13px] text-[#4C544F] leading-relaxed">
              <div className="font-medium text-[#141916]">Privacy &amp; Evaluation Boundary</div>
              <p>
                Your resume text stays local to your account database and is used strictly to generate practice follow-ups. Practice feedback, not a hiring prediction.
              </p>
            </div>
          </aside>

          {/* Right 8 Cols: Interactive Profile, Resume Intelligence & Security Forms */}
          <div className="lg:col-span-8">
            <ProfileForm
              initialName={user.name}
              email={user.email}
              initialResume={user.resumeText}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
