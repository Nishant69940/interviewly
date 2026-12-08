import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const questionSchema = z.object({
  id: z.string().optional(),
  subjectId: z.string().min(1),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  prompt: z.string().trim().min(10, "Question prompt must be at least 10 characters."),
  modelAnswer: z.string().trim().min(10, "Model answer must be at least 10 characters."),
  keyPoints: z.array(z.string().trim().min(1)).min(1, "Add at least one key point."),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid input." }, { status: 400 });
  }

  const created = await prisma.question.create({
    data: {
      subjectId: parsed.data.subjectId,
      difficulty: parsed.data.difficulty,
      prompt: parsed.data.prompt,
      modelAnswer: parsed.data.modelAnswer,
      keyPointsJson: JSON.stringify(parsed.data.keyPoints),
    },
    include: { subject: true },
  });

  return NextResponse.json({ question: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: "Invalid question update payload." }, { status: 400 });
  }

  const updated = await prisma.question.update({
    where: { id: parsed.data.id },
    data: {
      subjectId: parsed.data.subjectId,
      difficulty: parsed.data.difficulty,
      prompt: parsed.data.prompt,
      modelAnswer: parsed.data.modelAnswer,
      keyPointsJson: JSON.stringify(parsed.data.keyPoints),
    },
    include: { subject: true },
  });

  return NextResponse.json({ question: updated });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Question id is required." }, { status: 400 });
  }

  await prisma.question.delete({ where: { id } });
  return NextResponse.json({ ok: true, deletedId: id });
}
