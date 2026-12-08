import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStartOfTodayIST } from "@/lib/time";

export async function GET() {
  try {
    const [subjectCount, questionCount] = await Promise.all([
      prisma.subject.count(),
      prisma.question.count(),
    ]);

    const llmMode = process.env.LLM_MODE === "live" && process.env.LLM_API_KEY ? "live" : "mock";

    return NextResponse.json({
      status: "ok",
      database: "connected",
      subjects: subjectCount,
      questions: questionCount,
      llmMode,
      llmModel: process.env.LLM_MODEL || "deepseek-chat",
      istDayStartUtc: getStartOfTodayIST().toISOString(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { status: "error", database: "unreachable" },
      { status: 503 }
    );
  }
}
