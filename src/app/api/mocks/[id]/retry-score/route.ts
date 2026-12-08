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
  const turnId = typeof body?.turnId === "string" ? body.turnId : null;

  const session = await prisma.mockSession.findUnique({
    where: { id },
    include: { subject: true, turns: { include: { score: true } } },
  });
  if (!session || session.userId !== user.id) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  const targetTurns = turnId
    ? session.turns.filter((t) => t.id === turnId)
    : session.turns.filter((t) => !t.score || t.score.status !== "SCORED");

  for (const t of targetTurns) {
    let keyPoints: string[] = [];
    try {
      keyPoints = JSON.parse(t.keyPointsJson);
    } catch {
      keyPoints = [];
    }
    const res = await evaluateAnswer({
      subjectName: session.subject.name,
      questionText: t.questionText,
      keyPoints,
      answerText: t.answerText,
    });
    await prisma.answerScore.upsert({
      where: { turnId: t.id },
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
        turnId: t.id,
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

  const allScores = await prisma.answerScore.findMany({
    where: { turn: { sessionId: session.id }, status: "SCORED" },
  });
  const { totalScore } = computeSessionSummary(allScores);

  await prisma.mockSession.update({
    where: { id: session.id },
    data: { totalScore },
  });

  return NextResponse.json({ ok: true, totalScore });
}
