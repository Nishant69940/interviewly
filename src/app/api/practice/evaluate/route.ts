import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { evaluateAnswer } from "@/lib/llm";

const practiceEvalSchema = z.object({
  questionId: z.string().min(1),
  answerText: z
    .string()
    .trim()
    .min(10, "Write at least a brief explanation (10+ characters) before running AI rubric check.")
    .max(4000, "Answer must be under 4000 characters."),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = practiceEvalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const question = await prisma.question.findUnique({
    where: { id: parsed.data.questionId },
    include: { subject: true },
  });

  if (!question) {
    return NextResponse.json({ error: "Question not found." }, { status: 404 });
  }

  let keyPoints: string[] = [];
  try {
    keyPoints = JSON.parse(question.keyPointsJson);
  } catch {
    keyPoints = [];
  }

  try {
    const result = await evaluateAnswer({
      subjectName: question.subject.name,
      questionText: question.prompt,
      keyPoints,
      answerText: parsed.data.answerText,
    });

    return NextResponse.json({
      evaluation: {
        correctness: result.correctness,
        depth: result.depth,
        relevance: result.relevance,
        clarity: result.clarity,
        weightedTotal: result.weightedTotal,
        whatYouSaid: result.whatYouSaid,
        quotedEvidence: result.quotedEvidence,
        evidenceVerified: result.evidenceVerified,
        whatToAdd: result.whatToAdd,
        trySaying: result.trySaying,
        latencyMs: result.latencyMs,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Evaluator unavailable: ${err.message}`
            : "Could not evaluate answer right now.",
      },
      { status: 502 }
    );
  }
}
