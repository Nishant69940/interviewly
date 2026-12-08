import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

import { DAILY_MOCK_LIMIT } from "@/lib/constants";
import { expireStaleSessions, getStartOfTodayIST } from "@/lib/time";
import { analyzeResumeText } from "@/lib/pdf-parser";

const createMockSchema = z.object({
  subjectId: z.string().min(1),
  targetRole: z.string().trim().min(2).max(80),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  durationMin: z.union([z.literal(10), z.literal(15), z.literal(20)]),
  resumeSnapshot: z.string().max(4000).optional().default(""),
  interviewStyle: z.enum(["CORE_CS", "MIXED_PLACEMENT", "RESUME_GRILL"]).optional().default("CORE_CS"),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createMockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid mock configuration." },
      { status: 400 }
    );
  }

  // Expire any abandoned sessions first, then enforce daily limit of 5 non-sample mocks (IST day)
  await expireStaleSessions(user.id);
  const startOfDay = getStartOfTodayIST();
  const usedToday = await prisma.mockSession.count({
    where: {
      userId: user.id,
      isSample: false,
      startedAt: { gte: startOfDay },
    },
  });

  if (usedToday >= DAILY_MOCK_LIMIT) {
    return NextResponse.json(
      { error: "Daily limit of 5 timed mock interviews reached. Try untimed Practice until 12:00 AM." },
      { status: 429 }
    );
  }

  const subject = await prisma.subject.findUnique({ where: { id: parsed.data.subjectId } });
  if (!subject) {
    return NextResponse.json({ error: "Selected subject not found." }, { status: 404 });
  }

  // Pick an opening question from the curated bank
  const candidateQuestions = await prisma.question.findMany({
    where: { subjectId: subject.id, difficulty: parsed.data.difficulty },
    include: { topic: true },
  });
  const fallbackQuestions =
    candidateQuestions.length > 0
      ? candidateQuestions
      : await prisma.question.findMany({ where: { subjectId: subject.id }, include: { topic: true } });

  const chosen = fallbackQuestions[Math.floor(Math.random() * Math.max(1, fallbackQuestions.length))];

  let openingTopic = chosen?.topic?.title || subject.name;
  let openingQuestion =
    chosen?.prompt ||
    `Explain a core architectural trade-off in ${subject.name} relevant to ${parsed.data.targetRole}.`;
  let openingKeyPointsJson =
    chosen?.keyPointsJson || JSON.stringify(["Accurate definition", "Practical trade-off"]);

  if (parsed.data.interviewStyle === "RESUME_GRILL" && parsed.data.resumeSnapshot.trim().length >= 20) {
    const resumeProfile = analyzeResumeText(parsed.data.resumeSnapshot);
    if (resumeProfile.tailoredQuestions.length > 0) {
      const firstTailored = resumeProfile.tailoredQuestions[0];
      openingTopic = firstTailored.topicTitle;
      openingQuestion = firstTailored.prompt;
      openingKeyPointsJson = JSON.stringify(firstTailored.keyPoints);
    }
  }

  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + parsed.data.durationMin * 60_000);
  const effectiveRole =
    parsed.data.interviewStyle === "RESUME_GRILL" &&
    !parsed.data.targetRole.toLowerCase().includes("resume")
      ? `${parsed.data.targetRole} · Resume Grill`
      : parsed.data.interviewStyle === "MIXED_PLACEMENT" &&
        !parsed.data.targetRole.toLowerCase().includes("mixed")
      ? `${parsed.data.targetRole} · Mixed Round`
      : parsed.data.targetRole;

  const session = await prisma.mockSession.create({
    data: {
      userId: user.id,
      subjectId: subject.id,
      targetRole: effectiveRole.slice(0, 80),
      difficulty: parsed.data.difficulty,
      durationMin: parsed.data.durationMin,
      resumeSnapshot: parsed.data.resumeSnapshot,
      status: "ACTIVE",
      startedAt,
      endsAt,
      turns: {
        create: {
          turnIndex: 1,
          isFollowUp: false,
          topicTitle: openingTopic,
          questionText: openingQuestion,
          keyPointsJson: openingKeyPointsJson,
        },
      },
    },
    select: { id: true },
  });

  return NextResponse.json({ sessionId: session.id }, { status: 201 });
}
