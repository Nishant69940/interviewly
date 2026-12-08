import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { BlindRatingClient } from "@/components/BlindRatingClient";

export default async function BlindRatingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "RATER") redirect("/dashboard");

  // Explicitly select ONLY non-identifying fields + current user's own blind rating (NEVER AI score or other rater!)
  const studyTurns = await prisma.sessionTurn.findMany({
    where: { inStudySet: true },
    orderBy: { studyOrder: "asc" },
    select: {
      id: true,
      studyOrder: true,
      topicTitle: true,
      questionText: true,
      answerText: true,
      keyPointsJson: true,
      blindRatings: {
        where: { raterId: user.id },
        select: {
          correctness: true,
          depth: true,
          relevance: true,
          clarity: true,
          locked: true,
        },
      },
    },
  });

  const items = studyTurns.map((t, idx) => {
    let keyPoints: string[] = [];
    try {
      keyPoints = JSON.parse(t.keyPointsJson);
    } catch {
      keyPoints = [];
    }
    return {
      turnId: t.id,
      studyOrder: t.studyOrder ?? idx + 1,
      topicTitle: t.topicTitle,
      questionText: t.questionText,
      answerText: t.answerText,
      keyPoints,
      myRating: t.blindRatings[0] || null,
    };
  });

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-16">
      <AdminNav userName={user.name} role={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10">
        <BlindRatingClient items={items} />
      </main>
    </div>
  );
}
