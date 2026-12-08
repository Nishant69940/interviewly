import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeWeightedTotal } from "@/lib/scoring";

const ratingSchema = z.object({
  turnId: z.string().min(1),
  correctness: z.number().int().min(0).max(5),
  depth: z.number().int().min(0).max(5),
  relevance: z.number().int().min(0).max(5),
  clarity: z.number().int().min(0).max(5),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "RATER")) {
    return NextResponse.json({ error: "Forbidden: Rater or Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = ratingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "All 4 ratings must be integers between 0 and 5." }, { status: 400 });
  }

  const weightedTotal = computeWeightedTotal({
    correctness: parsed.data.correctness,
    depth: parsed.data.depth,
    relevance: parsed.data.relevance,
    clarity: parsed.data.clarity,
  });

  const saved = await prisma.blindRating.upsert({
    where: {
      turnId_raterId: {
        turnId: parsed.data.turnId,
        raterId: user.id,
      },
    },
    update: {
      correctness: parsed.data.correctness,
      depth: parsed.data.depth,
      relevance: parsed.data.relevance,
      clarity: parsed.data.clarity,
      weightedTotal,
      locked: true,
      lockedAt: new Date(),
    },
    create: {
      turnId: parsed.data.turnId,
      raterId: user.id,
      correctness: parsed.data.correctness,
      depth: parsed.data.depth,
      relevance: parsed.data.relevance,
      clarity: parsed.data.clarity,
      weightedTotal,
      locked: true,
      lockedAt: new Date(),
    },
  });

  // Never return AI scores or other rater's scores!
  return NextResponse.json({ ok: true, ratingId: saved.id, locked: true });
}
