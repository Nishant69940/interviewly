import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  topicId: z.string().min(1),
  completed: z.boolean(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const record = await prisma.topicProgress.upsert({
    where: {
      userId_topicId: {
        userId: user.id,
        topicId: parsed.data.topicId,
      },
    },
    update: { completed: parsed.data.completed },
    create: {
      userId: user.id,
      topicId: parsed.data.topicId,
      completed: parsed.data.completed,
    },
  });

  return NextResponse.json({ progress: record });
}
