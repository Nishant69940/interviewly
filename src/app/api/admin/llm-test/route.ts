import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { evaluateAnswer } from "@/lib/llm";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const mode = process.env.LLM_MODE || "mock";
  const model = process.env.LLM_MODEL || "deepseek-chat";
  const baseUrl = process.env.LLM_BASE_URL || "https://api.deepseek.com/v1";
  const hasKey = Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0);

  if (mode === "live" && !hasKey) {
    return NextResponse.json(
      {
        ok: false,
        mode,
        model,
        baseUrl,
        hasKey,
        error: "LLM_MODE is set to 'live' but LLM_API_KEY is empty in .env.",
      },
      { status: 400 }
    );
  }

  try {
    const started = Date.now();
    const res = await evaluateAnswer({
      subjectName: "DBMS",
      questionText: "Why does PostgreSQL use B+ Trees as its default index?",
      keyPoints: [
        "High fan-out in internal nodes reduces disk I/O depth",
        "Linked leaf nodes make range queries fast",
      ],
      answerText:
        "B+ Trees keep only keys in internal nodes for high fan-out and link all leaf pages sequentially, which keeps disk I/O low and makes range queries fast.",
    });

    return NextResponse.json({
      ok: true,
      mode,
      model,
      baseUrl,
      hasKey,
      latencyMs: Date.now() - started,
      sampleScore: res.weightedTotal,
      evidenceVerified: res.evidenceVerified,
      tokensUsed: res.promptTokens + res.completionTokens,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode,
        model,
        baseUrl,
        hasKey,
        error: err instanceof Error ? err.message : "LLM connection test failed.",
      },
      { status: 502 }
    );
  }
}
