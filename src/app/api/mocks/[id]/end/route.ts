import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { evaluateAnswer } from "@/lib/llm";
import { computeSessionSummary } from "@/lib/scoring";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason: "ENDED_EARLY" | "TIMED_OUT" =
    body?.reason === "TIMED_OUT" ? "TIMED_OUT" : "ENDED_EARLY";
  const draftTurnId = typeof body?.turnId === "string" ? body.turnId : null;
  const draftText = typeof body?.draftText === "string" ? body.draftText.trim() : "";

  const session = await prisma.mockSession.findUnique({
    where: { id },
    include: { subject: true, turns: { include: { score: true } } },
  });
  if (!session || session.userId !== user.id) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  // If student had an unsent draft when ending/timing out, save and score it
  if (draftTurnId && draftText) {
    const turn = session.turns.find((t) => t.id === draftTurnId);
    if (turn && !turn.answeredAt) {
      await prisma.sessionTurn.update({
        where: { id: turn.id },
        data: { answerText: draftText, answeredAt: new Date() },
      });
      let keyPoints: string[] = [];
      try {
        keyPoints = JSON.parse(turn.keyPointsJson);
      } catch {
        keyPoints = [];
      }
      const res = await evaluateAnswer({
        subjectName: session.subject.name,
        questionText: turn.questionText,
        keyPoints,
        answerText: draftText,
      });
      await prisma.answerScore.upsert({
        where: { turnId: turn.id },
        update: {
          status: "SCORED",
          correctness: res.correctness,
          depth: res.depth,
          relevance: res.relevance,
          clarity: res.clarity,
          weightedTotal: res.weightedTotal,
          whatYouSaid: res.whatYouSaid,
          quotedEvidence: res.quotedEvidence,
          evidenceVerified: res.evidenceVerified,
          whatToAdd: res.whatToAdd,
          trySaying: res.trySaying,
          evaluatorLabel: res.evaluatorLabel || "Hybrid NLP",
          latencyMs: res.latencyMs,
          usedFallback: Boolean(res.usedFallback),
          scoredAt: new Date(),
        },
        create: {
          turnId: turn.id,
          status: "SCORED",
          correctness: res.correctness,
          depth: res.depth,
          relevance: res.relevance,
          clarity: res.clarity,
          weightedTotal: res.weightedTotal,
          whatYouSaid: res.whatYouSaid,
          quotedEvidence: res.quotedEvidence,
          evidenceVerified: res.evidenceVerified,
          whatToAdd: res.whatToAdd,
          trySaying: res.trySaying,
          evaluatorLabel: res.evaluatorLabel || "Hybrid NLP",
          latencyMs: res.latencyMs,
          usedFallback: Boolean(res.usedFallback),
          scoredAt: new Date(),
        },
      });
    }
  }

  // Clean up any unanswered empty turn so early-ended sessions don't show false "waiting for scoring" warnings
  const unansweredEmptyIds = session.turns
    .filter((t) => !t.answeredAt && (!draftText || t.id !== draftTurnId))
    .map((t) => t.id);
  if (unansweredEmptyIds.length > 0) {
    await prisma.sessionTurn.deleteMany({
      where: { id: { in: unansweredEmptyIds } },
    });
  }

  const scored = await prisma.answerScore.findMany({
    where: { turn: { sessionId: session.id }, status: "SCORED" },
  });
  const { totalScore } = computeSessionSummary(scored);

  await prisma.mockSession.update({
    where: { id: session.id },
    data: {
      status: reason,
      completedAt: new Date(),
      totalScore,
    },
  });

  return NextResponse.json({ ok: true, sessionId: session.id, totalScore });
}
