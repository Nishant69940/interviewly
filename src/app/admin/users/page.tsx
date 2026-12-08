import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatEditorialDate(date: Date): string {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const mmm = SHORT_MONTHS[ist.getUTCMonth()] || "Jan";
  return `${dd} ${mmm} ${ist.getUTCFullYear()}`;
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter((p) => p && !/^(dr|prof|mr|ms|mrs)\.?$/i.test(p))
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "IN"
  );
}

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "RATER") redirect("/admin/study/rate");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { mockSessions: true, sqlProgress: true } },
    },
  });

  const studentCount = users.filter((u) => u.role === "STUDENT").length;
  const raterCount = users.filter((u) => u.role === "RATER").length;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const totalMocks = users.reduce((acc, u) => acc + u._count.mockSessions, 0);

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-16">
      <AdminNav userName={user.name} role={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12 flex flex-col gap-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#141916]/[0.12]">
          <div className="flex flex-col gap-1.5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#113D2E]">
              ADMIN DIRECTORY · {users.length} REGISTERED ACCOUNTS
            </div>
            <h1 className="font-editorial text-[36px] md:text-[42px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Users &amp; Role Ledger
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
            <span className="px-3.5 py-1.5 rounded-full bg-[#E4EEE9] border border-[#113D2E]/15 text-[#113D2E] font-semibold">
              {studentCount} STUDENT{studentCount === 1 ? "" : "S"}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#F8F1E7] border border-[#D48A3B]/40 text-[#9E5316] font-semibold">
              {raterCount} RATER{raterCount === 1 ? "" : "S"}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#FCFBFA] border border-[#141916]/[0.14] text-[#141916] font-semibold">
              {adminCount} ADMIN · {totalMocks} MOCKS
            </span>
          </div>
        </div>

        <section className="rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] overflow-x-auto shadow-[0_1px_2px_rgba(20,25,22,0.03)]">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#ECE9E1]/65 border-b border-[#141916]/[0.12] font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
                <th className="py-3.5 px-5">ACCOUNT</th>
                <th className="py-3.5 px-5">EMAIL</th>
                <th className="py-3.5 px-5">ROLE</th>
                <th className="py-3.5 px-5">JOINED</th>
                <th className="py-3.5 px-5 text-right">SQL SOLVED</th>
                <th className="py-3.5 px-5 text-right">INTERVIEWS</th>
              </tr>
            </thead>
            <tbody className="text-[14px]">
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-[#141916]/[0.09] last:border-b-0 hover:bg-[#F5F3EE]/60 transition-colors"
                >
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                          u.role === "ADMIN"
                            ? "bg-[#141916] text-[#F5F3EE]"
                            : u.role === "RATER"
                            ? "bg-[#F8F1E7] border border-[#D48A3B]/45 text-[#9E5316]"
                            : "bg-[#113D2E] text-[#F5F3EE]"
                        }`}
                      >
                        {getInitials(u.name)}
                      </span>
                      <span className="font-semibold text-[#141916]">{u.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 font-mono text-[13px] text-[#4C544F]">{u.email}</td>
                  <td className="py-4 px-5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold border ${
                        u.role === "ADMIN"
                          ? "bg-[#141916] text-[#F5F3EE] border-[#141916]"
                          : u.role === "RATER"
                          ? "bg-[#F8F1E7] text-[#9E5316] border-[#D48A3B]/45"
                          : "bg-[#E4EEE9] text-[#113D2E] border-[#113D2E]/20"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-4 px-5 font-mono text-[13px] text-[#4C544F] tabular-nums">
                    {formatEditorialDate(u.createdAt)}
                  </td>
                  <td className="py-4 px-5 text-right font-mono text-[13px] text-[#4C544F] tabular-nums">
                    {u._count.sqlProgress} / 12
                  </td>
                  <td className="py-4 px-5 text-right font-mono font-semibold text-[#141916] tabular-nums">
                    {u._count.mockSessions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
