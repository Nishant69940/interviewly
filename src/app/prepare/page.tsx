import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { PrepareBrowser } from "@/components/PrepareBrowser";

export default async function PreparePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const subjects = await prisma.subject.findMany({
    orderBy: { orderIndex: "asc" },
    include: {
      topics: {
        orderBy: { orderIndex: "asc" },
        include: {
          progress: {
            where: { userId: user.id },
          },
        },
      },
    },
  });

  const data = subjects.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    orderIndex: s.orderIndex,
    topics: s.topics.map((t) => ({
      id: t.id,
      orderIndex: t.orderIndex,
      title: t.title,
      completed: Boolean(t.progress[0]?.completed),
    })),
  }));

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12">
        <PrepareBrowser subjects={data} />
      </main>
    </div>
  );
}
