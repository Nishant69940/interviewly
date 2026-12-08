import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { executeSandboxedSql, SQL_CHALLENGES } from "@/lib/sql-sandbox";

const executeSchema = z.object({
  sql: z.string().min(1, "SQL query is required.").max(4000, "Query must be under 4000 characters."),
  challengeId: z.string().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = executeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message || "Invalid SQL payload." },
      { status: 400 }
    );
  }

  const output = executeSandboxedSql(parsed.data.sql, parsed.data.challengeId);

  let persisted = false;
  if (
    output.ok &&
    output.challengeVerification?.passed &&
    parsed.data.challengeId &&
    SQL_CHALLENGES.some((c) => c.id === parsed.data.challengeId)
  ) {
    try {
      await prisma.sqlChallengeProgress.upsert({
        where: {
          userId_challengeId: {
            userId: user.id,
            challengeId: parsed.data.challengeId,
          },
        },
        update: {
          bestMs: output.executionMs,
          usedIndex: output.usesIndex,
          solvedAt: new Date(),
        },
        create: {
          userId: user.id,
          challengeId: parsed.data.challengeId,
          bestMs: output.executionMs,
          usedIndex: output.usesIndex,
        },
      });
      persisted = true;
    } catch {
      // Keep query execution resilient if persistence fails transiently
    }
  }

  return NextResponse.json({ ...output, persisted }, { status: output.ok ? 200 : 400 });
}
