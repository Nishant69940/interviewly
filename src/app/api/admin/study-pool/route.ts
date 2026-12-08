import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const actionSchema = z.object({
  action: z.enum(["clear_demo", "sample_real"]),
  limit: z.number().int().min(1).max(50).optional().default(30),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid study pool action." }, { status: 400 });
  }

  if (parsed.data.action === "clear_demo") {
    const sampleTurns = await prisma.sessionTurn.findMany({
      where: { inStudySet: true, session: { isSample: true } },
      select: { id: true },
    });
    const ids = sampleTurns.map((t) => t.id);

    if (ids.length > 0) {
      await prisma.blindRating.deleteMany({ where: { turnId: { in: ids } } });
      await prisma.sessionTurn.updateMany({
        where: { id: { in: ids } },
        data: { inStudySet: false, studyOrder: null },
      });
    }

    return NextResponse.json({
      ok: true,
      clearedCount: ids.length,
      message:
        ids.length > 0
          ? `Cleared ${ids.length} seeded demo answers and their demo blind ratings.`
          : "No demo study answers were present.",
    });
  }

  // action === "sample_real": promote up to N real (non-sample), scored student answers into the Blind Study set
  const realTurns = await prisma.sessionTurn.findMany({
    where: {
      inStudySet: false,
      answerText: { not: "" },
      session: { isSample: false, status: { not: "ACTIVE" } },
      score: { status: "SCORED" },
    },
    orderBy: { answeredAt: "desc" },
    take: parsed.data.limit,
    select: { id: true },
  });

  if (realTurns.length === 0) {
    return NextResponse.json(
      {
        error:
          "No unpromoted real student answers found yet. Have students complete live mock interviews first.",
      },
      { status: 400 }
    );
  }

  const existingMax = await prisma.sessionTurn.aggregate({
    where: { inStudySet: true },
    _max: { studyOrder: true },
  });
  let nextOrder = (existingMax._max.studyOrder ?? 0) + 1;

  for (const t of realTurns) {
    await prisma.sessionTurn.update({
      where: { id: t.id },
      data: { inStudySet: true, studyOrder: nextOrder },
    });
    nextOrder += 1;
  }

  return NextResponse.json({
    ok: true,
    promotedCount: realTurns.length,
    message: `Promoted ${realTurns.length} real student answer(s) into the anonymized Blind Rating pool.`,
  });
}
