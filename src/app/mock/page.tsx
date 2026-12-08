import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { MockSetupForm } from "@/components/MockSetupForm";
import { DAILY_MOCK_LIMIT } from "@/lib/constants";
import { expireStaleSessions, getStartOfTodayIST } from "@/lib/time";

export default async function MockSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; style?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await expireStaleSessions(user.id);
  const { subject, style } = await searchParams;
  const initialStyle =
    style === "RESUME_GRILL" || style === "MIXED_PLACEMENT" || style === "CORE_CS"
      ? style
      : "CORE_CS";
  const startOfDay = getStartOfTodayIST();

  const [subjects, usedToday] = await Promise.all([
    prisma.subject.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.mockSession.count({
      where: {
        userId: user.id,
        isSample: false,
        startedAt: { gte: startOfDay },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12">
        <MockSetupForm
          subjects={subjects.map((s) => ({ id: s.id, slug: s.slug, name: s.name }))}
          initialSubjectSlug={subject}
          initialStyle={initialStyle}
          initialResume={user.resumeText}
          usedToday={usedToday}
          dailyLimit={DAILY_MOCK_LIMIT}
        />
      </main>
    </div>
  );
}
