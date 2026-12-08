import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LiveInterviewRoom } from "@/components/LiveInterviewRoom";
import { expireStaleSessions } from "@/lib/time";

export default async function LiveInterviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await expireStaleSessions(user.id);

  const { id } = await params;
  const session = await prisma.mockSession.findUnique({
    where: { id },
    include: {
      subject: true,
      turns: { orderBy: { turnIndex: "asc" } },
    },
  });

  if (!session || session.userId !== user.id) notFound();
  if (session.status !== "ACTIVE") {
    redirect(`/reports/${session.id}`);
  }

  const currentTurn =
    session.turns.find((t) => !t.answeredAt) || session.turns[session.turns.length - 1];
  if (!currentTurn) redirect(`/reports/${session.id}`);

  const completedHistory = session.turns
    .filter((t) => Boolean(t.answeredAt) && t.id !== currentTurn.id)
    .map((t) => ({
      turnIndex: t.turnIndex,
      isFollowUp: t.isFollowUp,
      questionText: t.questionText,
      answerText: t.answerText,
    }));

  const elapsedSec = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
  const answeredCount = completedHistory.length;

  return (
    <LiveInterviewRoom
      sessionId={session.id}
      subjectName={session.subject.name}
      targetRole={session.targetRole}
      endsAtIso={session.endsAt.toISOString()}
      initialTurn={{
        id: currentTurn.id,
        turnIndex: currentTurn.turnIndex,
        isFollowUp: currentTurn.isFollowUp,
        questionText: currentTurn.questionText,
      }}
      initialHistory={completedHistory}
      isResumed={elapsedSec > 15 || answeredCount > 0}
      answeredCount={answeredCount}
    />
  );
}
