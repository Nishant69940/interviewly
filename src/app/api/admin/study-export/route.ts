import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "RATER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const raters = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "RATER"] } },
    orderBy: { createdAt: "asc" },
    take: 2,
  });
  const turns = await prisma.sessionTurn.findMany({
    where: { inStudySet: true },
    orderBy: { studyOrder: "asc" },
    include: { score: true, blindRatings: true },
  });

  const [rA, rB] = raters;
  const bothDone =
    turns.length > 0 &&
    rA &&
    rB &&
    turns.every(
      (t) =>
        t.blindRatings.some((r) => r.raterId === rA.id && r.locked) &&
        t.blindRatings.some((r) => r.raterId === rB.id && r.locked)
    );

  if (!bothDone) {
    return NextResponse.json({ error: "Study export is locked until both raters finish." }, { status: 423 });
  }

  const header = "study_order,ai_total,rater_a_total,rater_b_total,ai_cor,a_cor,b_cor,ai_dep,a_dep,b_dep";
  const rows = turns.map((t) => {
    const a = t.blindRatings.find((r) => r.raterId === rA.id);
    const b = t.blindRatings.find((r) => r.raterId === rB.id);
    return [
      t.studyOrder,
      t.score?.weightedTotal ?? 0,
      a?.weightedTotal ?? 0,
      b?.weightedTotal ?? 0,
      t.score?.correctness ?? 0,
      a?.correctness ?? 0,
      b?.correctness ?? 0,
      t.score?.depth ?? 0,
      a?.depth ?? 0,
      b?.depth ?? 0,
    ].join(",");
  });

  return new NextResponse([header, ...rows].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="interviewly_blind_study_results.csv"',
    },
  });
}
