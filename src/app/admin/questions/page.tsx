import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { AdminQuestionsClient } from "@/components/AdminQuestionsClient";

export default async function AdminQuestionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "RATER") redirect("/admin/study/rate");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [subjects, questions] = await Promise.all([
    prisma.subject.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.question.findMany({
      include: { subject: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const rows = questions.map((q) => {
    let keyPoints: string[] = [];
    try {
      keyPoints = JSON.parse(q.keyPointsJson);
    } catch {
      keyPoints = [];
    }
    return {
      id: q.id,
      subjectId: q.subjectId,
      subjectName: q.subject.name,
      difficulty: q.difficulty as "EASY" | "MEDIUM" | "HARD",
      prompt: q.prompt,
      modelAnswer: q.modelAnswer,
      keyPoints,
    };
  });

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-16">
      <AdminNav userName={user.name} role={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10">
        <AdminQuestionsClient
          initialQuestions={rows}
          subjects={subjects.map((s) => ({ id: s.id, name: s.name }))}
        />
      </main>
    </div>
  );
}
