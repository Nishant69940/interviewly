import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { PracticeSession } from "@/components/PracticeSession";

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; topic?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { subject: subjectParam, topic: topicParam } = await searchParams;

  const [subjects, questions] = await Promise.all([
    prisma.subject.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.question.findMany({
      where: {
        isPracticeEligible: true,
        ...(topicParam ? { topicId: topicParam } : {}),
      },
      include: {
        subject: true,
        progress: { where: { userId: user.id } },
      },
      orderBy: [{ subject: { orderIndex: "asc" } }, { createdAt: "asc" }],
    }),
  ]);

  const formatted = questions.map((q) => {
    let keyPoints: string[] = [];
    try {
      keyPoints = JSON.parse(q.keyPointsJson);
    } catch {
      keyPoints = [];
    }
    const prog = q.progress[0];
    return {
      id: q.id,
      subjectSlug: q.subject.slug,
      subjectName: q.subject.name,
      difficulty: q.difficulty,
      prompt: q.prompt,
      modelAnswer: q.modelAnswer,
      keyPoints,
      mastered: Boolean(prog?.mastered),
      bookmarked: Boolean(prog?.bookmarked),
    };
  });

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-8 md:py-10">
        <PracticeSession
          questions={formatted}
          subjects={subjects.map((s) => ({ slug: s.slug, name: s.name }))}
          initialSubject={subjectParam || "all"}
        />
      </main>
    </div>
  );
}
