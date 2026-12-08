import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const progressSchema = z.object({
  questionId: z.string().min(1),
  mastered: z.boolean().optional(),
  bookmarked: z.boolean().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const { questionId, mastered, bookmarked } = parsed.data;

  const existing = await prisma.questionProgress.findUnique({
    where: { userId_questionId: { userId: user.id, questionId } },
  });

  const nextMastered = mastered ?? existing?.mastered ?? false;
  const nextBookmarked = bookmarked ?? existing?.bookmarked ?? false;

  const record = await prisma.questionProgress.upsert({
    where: { userId_questionId: { userId: user.id, questionId } },
    update: {
      mastered: nextMastered,
      bookmarked: nextBookmarked,
    },
    create: {
      userId: user.id,
      questionId,
      mastered: nextMastered,
      bookmarked: nextBookmarked,
    },
  });

  return NextResponse.json({ progress: record });
}
