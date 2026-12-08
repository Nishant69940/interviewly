import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { ReportView } from "@/components/ReportView";

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const session = await prisma.mockSession.findUnique({
    where: { id },
    include: {
      subject: true,
      turns: {
        orderBy: { turnIndex: "asc" },
        include: { score: true },
      },
    },
  });

  if (!session || (session.userId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12">
        <ReportView
          sessionId={session.id}
          subjectSlug={session.subject.slug}
          subjectName={session.subject.name}
          targetRole={session.targetRole}
          durationMin={session.durationMin}
          isSample={session.isSample}
          promptTokens={session.promptTokens}
          completionTokens={session.completionTokens}
          totalLatencyMs={session.totalLatencyMs}
          turns={session.turns.map((t) => {
            let keyPoints: string[] = [];
            try {
              keyPoints = JSON.parse(t.keyPointsJson || "[]");
            } catch {
              keyPoints = [];
            }
            return {
              id: t.id,
              turnIndex: t.turnIndex,
              topicTitle: t.topicTitle,
              questionText: t.questionText,
              answerText: t.answerText,
              keyPoints,
              score: t.score
                ? {
                    status: t.score.status,
                    correctness: t.score.correctness,
                    depth: t.score.depth,
                    relevance: t.score.relevance,
                    clarity: t.score.clarity,
                    weightedTotal: t.score.weightedTotal,
                    whatYouSaid: t.score.whatYouSaid,
                    quotedEvidence: t.score.quotedEvidence,
                    evidenceVerified: t.score.evidenceVerified,
                    whatToAdd: t.score.whatToAdd,
                    trySaying: t.score.trySaying,
                    evaluatorLabel: t.score.evaluatorLabel,
                    latencyMs: t.score.latencyMs,
                    usedFallback: t.score.usedFallback,
                  }
                : null,
            };
          })}
        />
      </main>
    </div>
  );
}
