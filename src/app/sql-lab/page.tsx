import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CandidateNav } from "@/components/CandidateNav";
import { SqlLabClient } from "@/components/SqlLabClient";
import { SQL_CHALLENGES, PLACEMENT_SCHEMA_DOCS } from "@/lib/sql-catalog";

export default async function SqlLabPage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [params, solvedRows] = await Promise.all([
    searchParams,
    prisma.sqlChallengeProgress.findMany({
      where: { userId: user.id },
      select: { challengeId: true },
    }),
  ]);

  const initialSolvedIds = solvedRows.map((r) => r.challengeId);

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-8 md:py-10">
        <SqlLabClient
          challenges={SQL_CHALLENGES}
          schemaDocs={PLACEMENT_SCHEMA_DOCS}
          initialSolvedIds={initialSolvedIds}
          initialChallengeId={params.challenge}
        />
      </main>
    </div>
  );
}
