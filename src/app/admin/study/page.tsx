import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { StudyPoolControls } from "@/components/StudyPoolControls";
import { LlmConnectionCard } from "@/components/LlmConnectionCard";
import { StudyScatterPlot } from "@/components/StudyScatterPlot";
import { StudyConfusionMatrix } from "@/components/StudyConfusionMatrix";
import {
  computeMAE,
  computePearsonR,
  computeQuadraticWeightedKappa,
} from "@/lib/scoring";

export default async function AdminStudyResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ demoPreview?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN" && user.role !== "RATER") redirect("/dashboard");

  const { demoPreview } = await searchParams;

  const [raters, studyTurns, telemetrySessions] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "RATER"] } },
      orderBy: { createdAt: "asc" },
      take: 2,
    }),
    prisma.sessionTurn.findMany({
      where: { inStudySet: true },
      orderBy: { studyOrder: "asc" },
      include: {
        score: true,
        blindRatings: true,
        session: { select: { isSample: true } },
      },
    }),
    prisma.mockSession.findMany({
      where: { status: { not: "ACTIVE" } },
      select: {
        id: true,
        isSample: true,
        promptTokens: true,
        completionTokens: true,
        totalLatencyMs: true,
      },
    }),
  ]);

  // Cost & Latency Telemetry (DeepSeek V3 rates: $0.27/1M input, $1.10/1M output, ~₹85/$)
  const totalSessions = telemetrySessions.length;
  const liveSessions = telemetrySessions.filter((s) => !s.isSample);
  const sumPrompt = telemetrySessions.reduce((a, b) => a + b.promptTokens, 0);
  const sumCompletion = telemetrySessions.reduce((a, b) => a + b.completionTokens, 0);
  const avgLatencyMs =
    totalSessions > 0
      ? Math.round(telemetrySessions.reduce((a, b) => a + b.totalLatencyMs, 0) / totalSessions)
      : 0;
  const estUsd = (sumPrompt / 1_000_000) * 0.27 + (sumCompletion / 1_000_000) * 1.1;
  const estInrPerSession = totalSessions > 0 ? ((estUsd * 85) / totalSessions).toFixed(2) : "0.00";

  const totalItems = studyTurns.length;
  const demoStudyCount = studyTurns.filter((t) => t.session.isSample).length;
  const realStudyCount = totalItems - demoStudyCount;
  const raterA = raters[0];
  const raterB = raters[1];

  const countA = raterA
    ? studyTurns.filter((t) => t.blindRatings.some((r) => r.raterId === raterA.id && r.locked)).length
    : 0;
  const countB = raterB
    ? studyTurns.filter((t) => t.blindRatings.some((r) => r.raterId === raterB.id && r.locked)).length
    : 0;

  const trulyUnlocked = totalItems > 0 && countA === totalItems && countB === totalItems;

  // Examiner Demo Preview: ONLY allowed on 100% seeded demo data so examiners can view
  // the Scatter Plot, 6x6 Confusion Matrix & Disagreement Inspector live during viva
  // without bypassing real thesis study integrity or CSV 423 lock.
  const canDemoPreview = !trulyUnlocked && demoStudyCount > 0 && realStudyCount === 0;
  const isDemoPreviewActive = canDemoPreview && demoPreview === "1";

  const pairedTurns =
    raterA && raterB
      ? studyTurns.filter(
          (t) =>
            t.blindRatings.some((r) => r.raterId === raterA.id && r.locked) &&
            t.blindRatings.some((r) => r.raterId === raterB.id && r.locked)
        )
      : [];

  const activeTurns = trulyUnlocked ? studyTurns : isDemoPreviewActive ? pairedTurns : [];
  const showVisuals = (trulyUnlocked || isDemoPreviewActive) && activeTurns.length >= 2 && Boolean(raterA && raterB);

  const dims = [
    { key: "correctness" as const, label: "Correctness (40)" },
    { key: "depth" as const, label: "Depth (25)" },
    { key: "relevance" as const, label: "Relevance (20)" },
    { key: "clarity" as const, label: "Clarity (15)" },
  ];

  const humanRows = dims.map((d) => {
    if (!showVisuals || !raterA || !raterB) {
      return { label: d.label, kappa: "[RESULT]", mae: "[RESULT]" };
    }
    const aVals = activeTurns.map(
      (t) => t.blindRatings.find((r) => r.raterId === raterA.id)?.[d.key] ?? 0
    );
    const bVals = activeTurns.map(
      (t) => t.blindRatings.find((r) => r.raterId === raterB.id)?.[d.key] ?? 0
    );
    return {
      label: d.label,
      kappa: String(computeQuadraticWeightedKappa(aVals, bVals, 5)),
      mae: String(computeMAE(aVals, bVals)),
    };
  });

  const aiRows = dims.map((d) => {
    if (!showVisuals || !raterA || !raterB) {
      return { label: d.label, pearson: "[RESULT]", mae: "[RESULT]" };
    }
    const aiVals = activeTurns.map((t) => t.score?.[d.key] ?? 0);
    const meanHuman = activeTurns.map((t) => {
      const a = t.blindRatings.find((r) => r.raterId === raterA.id)?.[d.key] ?? 0;
      const b = t.blindRatings.find((r) => r.raterId === raterB.id)?.[d.key] ?? 0;
      return (a + b) / 2;
    });
    return {
      label: d.label,
      pearson: String(computePearsonR(aiVals, meanHuman)),
      mae: String(computeMAE(aiVals, meanHuman)),
    };
  });

  const totalHuman =
    showVisuals && raterA && raterB
      ? {
          kappa: String(
            computePearsonR(
              activeTurns.map((t) => t.blindRatings.find((r) => r.raterId === raterA.id)?.weightedTotal ?? 0),
              activeTurns.map((t) => t.blindRatings.find((r) => r.raterId === raterB.id)?.weightedTotal ?? 0)
            )
          ),
          mae: String(
            computeMAE(
              activeTurns.map((t) => t.blindRatings.find((r) => r.raterId === raterA.id)?.weightedTotal ?? 0),
              activeTurns.map((t) => t.blindRatings.find((r) => r.raterId === raterB.id)?.weightedTotal ?? 0)
            )
          ),
        }
      : { kappa: "[RESULT]", mae: "[RESULT]" };

  const totalAI =
    showVisuals && raterA && raterB
      ? {
          pearson: String(
            computePearsonR(
              activeTurns.map((t) => t.score?.weightedTotal ?? 0),
              activeTurns.map((t) => {
                const a = t.blindRatings.find((r) => r.raterId === raterA.id)?.weightedTotal ?? 0;
                const b = t.blindRatings.find((r) => r.raterId === raterB.id)?.weightedTotal ?? 0;
                return (a + b) / 2;
              })
            )
          ),
          mae: String(
            computeMAE(
              activeTurns.map((t) => t.score?.weightedTotal ?? 0),
              activeTurns.map((t) => {
                const a = t.blindRatings.find((r) => r.raterId === raterA.id)?.weightedTotal ?? 0;
                const b = t.blindRatings.find((r) => r.raterId === raterB.id)?.weightedTotal ?? 0;
                return (a + b) / 2;
              })
            )
          ),
        }
      : { pearson: "[RESULT]", mae: "[RESULT]" };

  // Build 6x6 Correctness Confusion Matrix + Disagreement rows when unlocked/previewed
  const confusionMatrix: number[][] = Array.from({ length: 6 }, () => Array(6).fill(0));
  const disagreementRows =
    showVisuals && raterA && raterB
      ? activeTurns
          .map((t, i) => {
            const rA = t.blindRatings.find((r) => r.raterId === raterA.id);
            const rB = t.blindRatings.find((r) => r.raterId === raterB.id);
            const cA = Math.min(5, Math.max(0, rA?.correctness ?? 0));
            const cB = Math.min(5, Math.max(0, rB?.correctness ?? 0));
            confusionMatrix[cA][cB] += 1;

            const raterAScore = rA?.weightedTotal ?? 0;
            const raterBScore = rB?.weightedTotal ?? 0;
            const humanMean = (raterAScore + raterBScore) / 2;
            const aiScore = t.score?.weightedTotal ?? 0;
            return {
              studyOrder: t.studyOrder ?? i + 1,
              topicTitle: t.topicTitle,
              aiScore,
              raterAScore,
              raterBScore,
              humanMean,
              absDelta: Math.abs(aiScore - humanMean),
            };
          })
          .sort((a, b) => b.absDelta - a.absDelta)
      : [];

  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-16">
      <AdminNav userName={user.name} role={user.role} />
      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 flex flex-col gap-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E]">
              EVALUATION STUDY · INTER-RATER AGREEMENT
            </div>
            <h1 className="font-editorial text-[36px] md:text-[42px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Study Results
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {canDemoPreview ? (
              <a
                href={isDemoPreviewActive ? "/admin/study" : "/admin/study?demoPreview=1"}
                className={`px-5 py-2.5 rounded-full text-[13px] font-medium ${
                  isDemoPreviewActive ? "chip-editorial-active" : "btn-editorial-secondary"
                }`}
              >
                {isDemoPreviewActive
                  ? "Return to Blind Locked View"
                  : `Preview Demo Charts (${pairedTurns.length} paired)`}
              </a>
            ) : null}
            <Link
              href="/admin/study/rate"
              className="px-5 py-2.5 rounded-md bg-[#113D2E] hover:bg-[#0B2B20] text-white text-[14px] font-semibold"
            >
              Open Blind Rating →
            </Link>
            {trulyUnlocked ? (
              <a
                href="/api/admin/study-export"
                className="px-4 py-2.5 rounded-md border border-[#111614] text-[#141916] hover:bg-[#ECE9E1]/65 text-[13px] font-medium"
              >
                Export CSV
              </a>
            ) : null}
          </div>
        </div>

        {/* Lock Gate Banner */}
        <div
          className={`p-5 rounded-xl border-[1.5px] flex flex-wrap items-center justify-between gap-4 ${
            trulyUnlocked
              ? "bg-[#E4EEE9] border-[#113D2E]"
              : isDemoPreviewActive
              ? "bg-[#ECE9E1]/60 border-[#113D2E]"
              : "bg-[#F8F1E7] border-[#F59E0B]"
          }`}
        >
          <div className="flex flex-col gap-1">
            <div
              className={`font-mono text-[13px] font-semibold ${
                trulyUnlocked || isDemoPreviewActive ? "text-[#113D2E]" : "text-[#9E5316]"
              }`}
            >
              {trulyUnlocked
                ? `UNLOCKED · ALL ${totalItems} ANSWERS RATED BY BOTH HUMAN RATERS`
                : isDemoPreviewActive
                ? `EXAMINER DEMO PREVIEW · SHOWING ${pairedTurns.length} PAIRED SEEDED RATINGS (CSV EXPORT REMAINS 423 LOCKED)`
                : `LOCKED UNTIL BOTH RATERS FINISH ALL ${totalItems} ANSWERS`}
            </div>
            <div className="text-[14px] text-[#141916]">
              Rater A ({raterA?.name || "Rater A"}): <span className="font-mono font-semibold">{countA} / {totalItems}</span> locked · Rater B (
              {raterB?.name || "Rater B"}): <span className="font-mono font-semibold">{countB} / {totalItems}</span> locked.
            </div>
          </div>
          <span
            className={`font-mono px-3.5 py-2 rounded-md bg-white border text-[12px] font-semibold ${
              trulyUnlocked
                ? "border-[#113D2E] text-[#113D2E]"
                : isDemoPreviewActive
                ? "border-[#113D2E] text-[#113D2E]"
                : "border-[#F59E0B] text-[#9E5316]"
            }`}
          >
            Status: {trulyUnlocked ? "Unlocked" : isDemoPreviewActive ? "Demo Preview" : "Locked"}
          </span>
        </div>

        {/* Two Agreement Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <section className="border border-[#141916]/[0.12] rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#ECE9E1]/65 border-b border-[#141916]/[0.12] text-[15px] font-semibold text-[#141916]">
              Human vs Human Agreement (Rater A vs Rater B)
            </div>
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[#141916]/[0.12] font-mono text-[12px] font-semibold text-[#4C544F]">
                  <th className="py-3 px-5">DIMENSION</th>
                  <th className="py-3 px-5">KAPPA / r</th>
                  <th className="py-3 px-5">MAE</th>
                </tr>
              </thead>
              <tbody>
                {humanRows.map((row) => (
                  <tr key={row.label} className="border-b border-[#141916]/[0.12]">
                    <td className="py-3.5 px-5 text-[#141916]">{row.label}</td>
                    <td className="py-3.5 px-5 font-mono text-[#4C544F]">{row.kappa}</td>
                    <td className="py-3.5 px-5 font-mono text-[#4C544F]">{row.mae}</td>
                  </tr>
                ))}
                <tr className="bg-[#ECE9E1]/65 font-semibold">
                  <td className="py-3.5 px-5 text-[#141916]">Total Score (100)</td>
                  <td className="py-3.5 px-5 font-mono text-[#141916]">{totalHuman.kappa}</td>
                  <td className="py-3.5 px-5 font-mono text-[#141916]">{totalHuman.mae}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="border border-[#141916]/[0.12] rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#ECE9E1]/65 border-b border-[#141916]/[0.12] text-[15px] font-semibold text-[#141916]">
              AI vs Human Agreement (AI vs Mean Human)
            </div>
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[#141916]/[0.12] font-mono text-[12px] font-semibold text-[#4C544F]">
                  <th className="py-3 px-5">DIMENSION</th>
                  <th className="py-3 px-5">PEARSON r</th>
                  <th className="py-3 px-5">MAE</th>
                </tr>
              </thead>
              <tbody>
                {aiRows.map((row) => (
                  <tr key={row.label} className="border-b border-[#141916]/[0.12]">
                    <td className="py-3.5 px-5 text-[#141916]">{row.label}</td>
                    <td className="py-3.5 px-5 font-mono text-[#4C544F]">{row.pearson}</td>
                    <td className="py-3.5 px-5 font-mono text-[#4C544F]">{row.mae}</td>
                  </tr>
                ))}
                <tr className="bg-[#ECE9E1]/65 font-semibold">
                  <td className="py-3.5 px-5 text-[#141916]">Total Score (100)</td>
                  <td className="py-3.5 px-5 font-mono text-[#141916]">{totalAI.pearson}</td>
                  <td className="py-3.5 px-5 font-mono text-[#141916]">{totalAI.mae}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>

        {/* Scatter Plot Visualization */}
        <StudyScatterPlot
          unlocked={showVisuals}
          pearsonR={totalAI.pearson}
          mae={totalAI.mae}
          completedCount={Math.min(countA, countB)}
          totalCount={totalItems}
          points={disagreementRows.map((d) => ({
            studyOrder: d.studyOrder,
            topicTitle: d.topicTitle,
            humanMean: d.humanMean,
            aiScore: d.aiScore,
          }))}
        />

        {/* 6x6 Confusion Matrix Heatmap & Top Disagreement Inspector */}
        <StudyConfusionMatrix
          unlocked={showVisuals}
          matrix={confusionMatrix}
          disagreements={disagreementRows}
          labelA={raterA?.name || "Rater A"}
          labelB={raterB?.name || "Rater B"}
        />

        {/* LLM Cost & Latency Telemetry (Thesis Evaluation Table) */}
        <section className="p-6 rounded-xl bg-[#ECE9E1]/65 border border-[#141916]/[0.12] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
              SYSTEM TELEMETRY · COST &amp; LATENCY (DEEPSEEK V3 ESTIMATE)
            </div>
            <div className="font-mono text-[12px] text-[#4C544F]">
              {liveSessions.length} live session(s) · {totalSessions - liveSessions.length} seeded sample session(s)
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-white border border-[#141916]/[0.12]">
              <div className="font-mono text-[11px] font-semibold text-[#4C544F]">TOTAL TOKENS LOGGED</div>
              <div className="font-mono text-[22px] font-semibold text-[#141916] mt-1">
                {(sumPrompt + sumCompletion).toLocaleString()}
              </div>
              <div className="font-mono text-[12px] text-[#4C544F] mt-0.5">
                {sumPrompt} in / {sumCompletion} out
              </div>
            </div>
            <div className="p-4 rounded-lg bg-white border border-[#141916]/[0.12]">
              <div className="font-mono text-[11px] font-semibold text-[#4C544F]">AVG AI LATENCY / SESSION</div>
              <div className="font-mono text-[22px] font-semibold text-[#141916] mt-1">
                {avgLatencyMs} ms
              </div>
              <div className="text-[12px] text-[#4C544F] mt-0.5">Across {totalSessions} sessions</div>
            </div>
            <div className="p-4 rounded-lg bg-white border border-[#141916]/[0.12]">
              <div className="font-mono text-[11px] font-semibold text-[#4C544F]">EST. COST / MOCK (INR)</div>
              <div className="font-mono text-[22px] font-semibold text-[#113D2E] mt-1">
                ₹{estInrPerSession}
              </div>
              <div className="text-[12px] text-[#4C544F] mt-0.5">At DeepSeek V3 rates</div>
            </div>
            <div className="p-4 rounded-lg bg-white border border-[#141916]/[0.12]">
              <div className="font-mono text-[11px] font-semibold text-[#4C544F]">STUDY DATA STATUS</div>
              <div
                className={`text-[16px] font-semibold mt-1 ${
                  realStudyCount > 0 && demoStudyCount === 0
                    ? "text-[#113D2E]"
                    : "text-[#9E5316]"
                }`}
              >
                {realStudyCount > 0 && demoStudyCount === 0
                  ? `${realStudyCount} Real Answers`
                  : demoStudyCount > 0 && realStudyCount === 0
                  ? "Seeded Demo"
                  : `${realStudyCount} Real / ${demoStudyCount} Demo`}
              </div>
              <div className="text-[12px] text-[#4C544F] mt-0.5">
                {demoStudyCount > 0 ? "Clear demo before thesis run" : "Ready for thesis export"}
              </div>
            </div>
          </div>
        </section>

        {user.role === "ADMIN" ? (
          <>
            <LlmConnectionCard
              mode={process.env.LLM_MODE || "mock"}
              model={process.env.LLM_MODEL || "deepseek-chat"}
              baseUrl={process.env.LLM_BASE_URL || "https://api.deepseek.com/v1"}
              hasKey={Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0)}
            />
            <StudyPoolControls demoCount={demoStudyCount} realCount={realStudyCount} />
          </>
        ) : null}
      </main>
    </div>
  );
}
