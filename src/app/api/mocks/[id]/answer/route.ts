import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { evaluateAnswer, generateFollowUpQuestion } from "@/lib/llm";
import { computeSessionSummary } from "@/lib/scoring";

const answerSchema = z.object({
  turnId: z.string().min(1),
  answerText: z.string().trim().min(1, "Please speak or type an answer before sending."),
  inputMode: z.enum(["VOICE", "TEXT", "MIXED"]).default("TEXT"),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const parsed = answerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid answer." },
      { status: 400 }
    );
  }

  const session = await prisma.mockSession.findUnique({
    where: { id },
    include: { subject: true, turns: { orderBy: { turnIndex: "asc" } } },
  });
  if (!session || session.userId !== user.id) {
    return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
  }
  if (session.status !== "ACTIVE") {
    return NextResponse.json({ completed: true, sessionId: session.id });
  }

  const turn = session.turns.find((t) => t.id === parsed.data.turnId);
  if (!turn) {
    return NextResponse.json({ error: "Turn not found." }, { status: 404 });
  }

  // Save answer immediately
  await prisma.sessionTurn.update({
    where: { id: turn.id },
    data: {
      answerText: parsed.data.answerText,
      inputMode: parsed.data.inputMode,
      answeredAt: new Date(),
    },
  });

  // Evaluate answer (gracefully captures failure as status: FAILED so Retry scoring works!)
  let keyPoints: string[] = [];
  try {
    keyPoints = JSON.parse(turn.keyPointsJson);
  } catch {
    keyPoints = [];
  }

  let addedPromptTokens = 0;
  let addedCompletionTokens = 0;
  let addedLatencyMs = 0;

  try {
    const evalResult = await evaluateAnswer({
      subjectName: session.subject.name,
      questionText: turn.questionText,
      keyPoints,
      answerText: parsed.data.answerText,
    });
    addedPromptTokens += evalResult.promptTokens;
    addedCompletionTokens += evalResult.completionTokens;
    addedLatencyMs += evalResult.latencyMs;

    await prisma.answerScore.upsert({
      where: { turnId: turn.id },
      update: {
        status: "SCORED",
        correctness: evalResult.correctness,
        depth: evalResult.depth,
        relevance: evalResult.relevance,
        clarity: evalResult.clarity,
        weightedTotal: evalResult.weightedTotal,
        whatYouSaid: evalResult.whatYouSaid,
        quotedEvidence: evalResult.quotedEvidence,
        evidenceVerified: evalResult.evidenceVerified,
        whatToAdd: evalResult.whatToAdd,
        trySaying: evalResult.trySaying,
        evaluatorLabel: evalResult.evaluatorLabel || "Hybrid NLP",
        latencyMs: evalResult.latencyMs,
        usedFallback: Boolean(evalResult.usedFallback),
        scoredAt: new Date(),
      },
      create: {
        turnId: turn.id,
        status: "SCORED",
        correctness: evalResult.correctness,
        depth: evalResult.depth,
        relevance: evalResult.relevance,
        clarity: evalResult.clarity,
        weightedTotal: evalResult.weightedTotal,
        whatYouSaid: evalResult.whatYouSaid,
        quotedEvidence: evalResult.quotedEvidence,
        evidenceVerified: evalResult.evidenceVerified,
        whatToAdd: evalResult.whatToAdd,
        trySaying: evalResult.trySaying,
        evaluatorLabel: evalResult.evaluatorLabel || "Hybrid NLP",
        latencyMs: evalResult.latencyMs,
        usedFallback: Boolean(evalResult.usedFallback),
        scoredAt: new Date(),
      },
    });
  } catch {
    await prisma.answerScore.upsert({
      where: { turnId: turn.id },
      update: { status: "FAILED" },
      create: { turnId: turn.id, status: "FAILED" },
    });
  }

  const now = new Date();
  const timeExpired = now >= session.endsAt;

  // Complete session if turn 5 or time is up
  if (turn.turnIndex >= 5 || timeExpired) {
    const scoredTurns = await prisma.answerScore.findMany({
      where: { turn: { sessionId: session.id }, status: "SCORED" },
    });
    const { totalScore: avgScore } = computeSessionSummary(scoredTurns);

    await prisma.mockSession.update({
      where: { id: session.id },
      data: {
        status: timeExpired ? "TIMED_OUT" : "COMPLETED",
        completedAt: now,
        totalScore: avgScore,
        promptTokens: { increment: addedPromptTokens },
        completionTokens: { increment: addedCompletionTokens },
        totalLatencyMs: { increment: addedLatencyMs },
      },
    });

    return NextResponse.json({ completed: true, sessionId: session.id });
  }

  // Otherwise generate next adaptive question (up to turn 5)
  const nextTurnIndex = turn.turnIndex + 1;
  const isMixedRound = session.targetRole.toLowerCase().includes("mixed");

  let nextQuestionText = "";
  let nextIsFollowUp = true;
  let nextTopicTitle = session.subject.name;
  let nextKeyPoints: string[] = [];

  // In a Mixed Placement Round, rotate across distinct CS subjects on turns 2, 4, 5 (with turn 3 as adaptive follow-up/resume)
  if (isMixedRound && (nextTurnIndex === 2 || nextTurnIndex === 4 || nextTurnIndex === 5)) {
    const allSubjects = await prisma.subject.findMany({ orderBy: { orderIndex: "asc" } });
    const otherSubjects = allSubjects.filter((s) => s.id !== session.subjectId);
    const targetSub = otherSubjects[(nextTurnIndex - 2) % Math.max(1, otherSubjects.length)] || session.subject;
    const bankQs = await prisma.question.findMany({
      where: { subjectId: targetSub.id, difficulty: session.difficulty },
      include: { topic: true },
    });
    const fallbackQs =
      bankQs.length > 0
        ? bankQs
        : await prisma.question.findMany({ where: { subjectId: targetSub.id }, include: { topic: true } });
    const picked = fallbackQs[Math.floor(Math.random() * Math.max(1, fallbackQs.length))];

    if (picked) {
      nextQuestionText = picked.prompt;
      nextIsFollowUp = false;
      nextTopicTitle = `${targetSub.name} · ${picked.topic?.title || "Core"}`;
      try {
        nextKeyPoints = JSON.parse(picked.keyPointsJson);
      } catch {
        nextKeyPoints = ["Accurate mechanism", "Concrete trade-off"];
      }
    }
  }

  if (!nextQuestionText) {
    const followUp = await generateFollowUpQuestion({
      subjectName: session.subject.name,
      targetRole: session.targetRole,
      difficulty: session.difficulty,
      previousQuestion: turn.questionText,
      previousAnswer: parsed.data.answerText,
      resumeText: session.resumeSnapshot,
      turnIndex: nextTurnIndex,
    });
    nextQuestionText = followUp.questionText;
    nextIsFollowUp = followUp.isFollowUp;
    nextTopicTitle = followUp.topicTitle;
    nextKeyPoints = followUp.keyPoints;
    addedPromptTokens += followUp.promptTokens;
    addedCompletionTokens += followUp.completionTokens;
    addedLatencyMs += followUp.latencyMs;
  }

  const nextTurn = await prisma.sessionTurn.create({
    data: {
      sessionId: session.id,
      turnIndex: nextTurnIndex,
      isFollowUp: nextIsFollowUp,
      topicTitle: nextTopicTitle,
      questionText: nextQuestionText,
      keyPointsJson: JSON.stringify(nextKeyPoints),
    },
  });

  await prisma.mockSession.update({
    where: { id: session.id },
    data: {
      promptTokens: { increment: addedPromptTokens },
      completionTokens: { increment: addedCompletionTokens },
      totalLatencyMs: { increment: addedLatencyMs },
    },
  });

  return NextResponse.json({
    completed: false,
    nextTurn: {
      id: nextTurn.id,
      turnIndex: nextTurn.turnIndex,
      isFollowUp: nextTurn.isFollowUp,
      topicTitle: nextTurn.topicTitle,
      questionText: nextTurn.questionText,
    },
  });
}
