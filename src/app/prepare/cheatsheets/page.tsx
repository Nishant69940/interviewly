import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CandidateNav } from "@/components/CandidateNav";
import { CheatSheetsClient } from "@/components/CheatSheetsClient";
import { PLACEMENT_CHEATSHEETS } from "@/lib/cheatsheets";

export default async function CheatSheetsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { subject } = await searchParams;

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      <CandidateNav userName={user.name} userRole={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-10 md:py-12">
        <CheatSheetsClient sheets={PLACEMENT_CHEATSHEETS} initialSubject={subject || "all"} />
      </main>
    </div>
  );
}
