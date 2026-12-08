"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Printer, RefreshCw } from "lucide-react";
import { computeSessionSummary } from "@/lib/scoring";
import {
  annotateTranscript,
  evaluateConceptCoverage,
  analyzeDelivery,
} from "@/lib/nlp-analytics";

interface ReportTurn {
  id: string;
  turnIndex: number;
  topicTitle: string;
  questionText: string;
  answerText: string;
  keyPoints?: string[];
  score: {
    status: string;
    correctness: number;
    depth: number;
    relevance: number;
    clarity: number;
    weightedTotal: number;
    whatYouSaid: string;
    quotedEvidence: string;
    evidenceVerified: boolean;
    whatToAdd: string;
    trySaying: string;
    evaluatorLabel?: string;
    latencyMs?: number;
    usedFallback?: boolean;
  } | null;
}

function formatLatency(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "<10ms";
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms)}ms`;
}

function getProvenanceStyle(label: string, usedFallback: boolean) {
  if (usedFallback) {
    return {
      pill: "bg-[#F8F1E7] border-[#D48A3B]/45 text-[#9E5316]",
      dot: "bg-[#C27A34]",
      title: "Live LLM timed out or rate-limited; scored cleanly via offline Hybrid NLP fallback",
    };
  }
  if (!label.startsWith("Hybrid")) {
    return {
      pill: "bg-[#E4EEE9] border-[#113D2E]/25 text-[#113D2E]",
      dot: "bg-[#10B981]",
      title: "Scored live by external LLM API with deterministic server-side rubric arithmetic",
    };
  }
  return {
    pill: "bg-[#FCFBFA] border-[#141916]/[0.14] text-[#4C544F]",
    dot: "bg-[#4C544F]",
    title: "Scored locally via deterministic Hybrid NLP engine (TF-IDF + concept coverage)",
  };
}

export function ReportView({
  sessionId,
  subjectSlug,
  subjectName,
  targetRole,
  durationMin,
  isSample,
  turns,
  totalLatencyMs,
}: {
  sessionId: string;
  subjectSlug: string;
  subjectName: string;
  targetRole: string;
  durationMin: number;
  isSample: boolean;
  turns: ReportTurn[];
  promptTokens?: number;
  completionTokens?: number;
  totalLatencyMs?: number;
}) {
  const router = useRouter();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [retrying, setRetrying] = useState(false);

  const scoredTurns = turns.filter((t) => t.score && t.score.status === "SCORED");
  const pendingTurns = turns.filter(
    (t) => t.answerText.trim().length > 0 && (!t.score || t.score.status !== "SCORED")
  );

  const { avgAxes, axisPoints, totalScore } = computeSessionSummary(
    scoredTurns.map((t) => t.score!)
  );

  const activeTurn = turns[selectedIdx] || turns[0];
  const lowestAxis = Object.entries(avgAxes).sort((a, b) => a[1] - b[1])[0];

  // Aggregate session-level evaluator provenance across scored turns
  const liveTurn = scoredTurns.find(
    (t) => t.score?.evaluatorLabel && !t.score.evaluatorLabel.startsWith("Hybrid") && !t.score.usedFallback
  );
  const fallbackTurn = scoredTurns.find((t) => t.score?.usedFallback);
  const sessionEvaluatorLabel = liveTurn
    ? liveTurn.score!.evaluatorLabel!
    : fallbackTurn
    ? fallbackTurn.score!.evaluatorLabel || "Hybrid NLP (Fallback)"
    : scoredTurns[0]?.score?.evaluatorLabel || "Hybrid NLP";
  const sessionUsedFallback = Boolean(!liveTurn && fallbackTurn);
  const latencies = scoredTurns
    .map((t) => t.score?.latencyMs ?? 0)
    .filter((ms) => ms > 0);
  const avgLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((acc, ms) => acc + ms, 0) / latencies.length)
      : totalLatencyMs && scoredTurns.length > 0
      ? Math.round(totalLatencyMs / scoredTurns.length)
      : 0;
  const sessionProvenance = getProvenanceStyle(sessionEvaluatorLabel, sessionUsedFallback);

  const activeTurnLabel = activeTurn?.score?.evaluatorLabel || "Hybrid NLP";
  const activeTurnFallback = Boolean(activeTurn?.score?.usedFallback);
  const activeTurnProvenance = getProvenanceStyle(activeTurnLabel, activeTurnFallback);

  const activeSegments = activeTurn
    ? annotateTranscript(activeTurn.answerText, activeTurn.keyPoints || [])
    : [];
  const activeCoverage = activeTurn
    ? evaluateConceptCoverage(activeTurn.answerText, activeTurn.keyPoints || [])
    : [];
  const activeDelivery = activeTurn ? analyzeDelivery(activeTurn.answerText) : null;

  async function handleRetry(turnId?: string) {
    setRetrying(true);
    try {
      await fetch(`/api/mocks/${sessionId}/retry-score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ turnId }),
      });
      router.refresh();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Clean Header — never orphans duration or stacks right-column controls awkwardly */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#141916]/[0.12]">
        <div className="flex flex-col gap-1.5">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            {subjectName.toUpperCase()} · {durationMin} MIN · {targetRole}
          </div>
          <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            Scored Feedback Report
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {scoredTurns.length > 0 ? (
            <span
              title={sessionProvenance.title}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-mono text-[11.5px] font-semibold tabular-nums ${sessionProvenance.pill}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${sessionProvenance.dot}`} />
              <span>
                {sessionEvaluatorLabel}
                {avgLatencyMs > 0 ? ` · ${formatLatency(avgLatencyMs)}` : ""}
              </span>
            </span>
          ) : null}
          <span className="px-3.5 py-2 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] text-[13px] font-medium text-[#4C544F]">
            Practice feedback, not a hiring prediction.
          </span>
          {isSample ? (
            <span className="px-3 py-2 rounded-lg bg-[#E4EEE9] font-mono text-[12px] font-semibold text-[#113D2E]">
              SAMPLE DATA
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print btn-editorial-secondary inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#113D2E]" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Pending / Failed Scoring Banner */}
      {pendingTurns.length > 0 ? (
        <div className="p-5 rounded-xl bg-[#F8F1E7] border-[1.5px] border-[#D97706] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="font-mono text-[12px] font-semibold text-[#9E5316]">
              {pendingTurns.length} ANSWER{pendingTurns.length > 1 ? "S" : ""} WAITING FOR SCORING
            </div>
            <div className="text-[14px] text-[#141916]">
              Your answer text is saved safely. Retry scoring to finalize the complete report.
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleRetry()}
            disabled={retrying}
            className="btn-editorial-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retrying ? "animate-spin" : ""}`} />
            <span>{retrying ? "Retrying..." : "Retry scoring"}</span>
          </button>
        </div>
      ) : null}

      {/* Score Overview Row: Calibrated Radial Scorecard + Precision 4-Axis Meters */}
      <div className="flex flex-col lg:flex-row gap-7 items-stretch">
        <div className="w-full lg:w-[330px] shrink-0 p-7 rounded-2xl editorial-evergreen-card text-[#F5F3EE] flex flex-col justify-between gap-5">
          <div className="relative z-10 flex items-center justify-between font-mono text-[10.5px] font-medium tracking-[0.08em] text-[#B6D3C7]">
            <span className="inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D48A3B]" />
              <span>CALIBRATED SCORE</span>
            </span>
            <span>WEIGHTED</span>
          </div>

          <div className="relative z-10 flex items-center gap-5">
            {/* Precision Radial Arc Gauge */}
            <div className="relative w-[108px] h-[108px] shrink-0">
              <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r="46"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.14"
                  strokeWidth="6"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="46"
                  fill="none"
                  stroke="#A7F3D0"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="289.03"
                  strokeDashoffset={Number((289.03 * (1 - Math.max(0, Math.min(100, totalScore)) / 100)).toFixed(2))}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-editorial text-[38px] leading-none text-white tabular-nums">
                  {totalScore}
                </span>
                <span className="font-mono text-[10px] text-[#B6D3C7] mt-0.5">/ 100</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-editorial text-[20px] leading-snug text-[#FAF8F4]">
                {totalScore >= 80
                  ? "Placement-ready"
                  : totalScore >= 65
                  ? "Solid foundation"
                  : "Needs tightening"}
              </span>
              <span className="font-mono text-[11px] leading-relaxed text-[#CFE2DA] tabular-nums">
                {axisPoints.correctness} + {axisPoints.depth} + {axisPoints.relevance} +{" "}
                {axisPoints.clarity} = {totalScore}
              </span>
            </div>
          </div>

          <div className="relative z-10 pt-3 border-t border-white/[0.12] font-mono text-[10.5px] text-[#9BBFB1]">
            Formula: round(Σ axis ÷ 5 × weight)
          </div>
        </div>

        <div className="flex-1 p-7 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col justify-center gap-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
              RUBRIC BREAKDOWN (4 WEIGHTED AXES)
            </span>
            <span className="font-mono text-[11px] text-[#4C544F]">SCORE / 5 (PTS)</span>
          </div>
          <div className="flex flex-col gap-4">
            {(
              [
                ["Correctness", 40, avgAxes.correctness, axisPoints.correctness],
                ["Depth", 25, avgAxes.depth, axisPoints.depth],
                ["Relevance", 20, avgAxes.relevance, axisPoints.relevance],
                ["Clarity", 15, avgAxes.clarity, axisPoints.clarity],
              ] as const
            ).map(([label, weight, score, pts]) => {
              const isLow = score <= 3;
              return (
                <div key={label} className="flex items-center gap-4">
                  <div className="w-[150px] sm:w-[175px] shrink-0 text-[14px] font-medium text-[#141916]">
                    {label}{" "}
                    <span className="font-mono text-[11.5px] text-[#4C544F]">({weight}%)</span>
                  </div>
                  <div className="flex-1 h-2 rounded-full bg-[#ECE9E1] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isLow ? "bg-[#C27A34]" : "bg-[#113D2E]"}`}
                      style={{ width: `${(score / 5) * 100}%` }}
                    />
                  </div>
                  <div
                    className={`w-[100px] shrink-0 text-right font-mono text-[13px] font-semibold tabular-nums ${
                      isLow ? "text-[#9E5316]" : "text-[#141916]"
                    }`}
                  >
                    {score}/5 ({pts})
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Per-Question Switcher Strip — sculpted editorial choice cards */}
      <div className="flex flex-wrap gap-3">
        {turns.map((t, idx) => {
          const active = idx === selectedIdx;
          const sc = t.score?.status === "SCORED" ? `${t.score.weightedTotal} / 100` : "Pending";
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`min-w-[200px] flex-1 max-w-[360px] p-4 rounded-xl text-left flex flex-col gap-1 cursor-pointer ${
                active ? "choice-card-active" : "choice-card"
              }`}
            >
              <span className="text-[12.5px] font-medium text-[#4C544F]">
                Q{t.turnIndex} · {t.topicTitle}
              </span>
              <span
                className={`font-editorial text-[24px] leading-tight tabular-nums ${
                  active
                    ? "text-[#113D2E]"
                    : t.score && t.score.weightedTotal < 70
                    ? "text-[#9E5316]"
                    : "text-[#141916]"
                }`}
              >
                {sc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Question Feedback Detail */}
      {activeTurn ? (
        <section className="p-6 md:p-8 rounded-2xl border border-[#141916]/[0.12] bg-white flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141916]/[0.09]">
            <h2 className="text-[18px] font-semibold text-[#141916] leading-snug">
              Q{activeTurn.turnIndex}: {activeTurn.questionText}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {activeTurn.score?.status === "SCORED" ? (
                <span
                  title={activeTurnProvenance.title}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[11px] font-semibold tabular-nums ${activeTurnProvenance.pill}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${activeTurnProvenance.dot}`} />
                  <span>
                    {activeTurnLabel}
                    {(activeTurn.score.latencyMs ?? 0) > 0
                      ? ` · ${formatLatency(activeTurn.score.latencyMs!)}`
                      : ""}
                  </span>
                </span>
              ) : null}
              <span className="font-mono text-[15px] font-semibold text-[#113D2E] tabular-nums">
                {activeTurn.score?.status === "SCORED"
                  ? `${activeTurn.score.weightedTotal} / 100`
                  : "Waiting for scoring"}
              </span>
            </div>
          </div>

          {activeTurn.score?.status === "SCORED" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#4C544F]">
                    WHAT YOU SAID
                  </div>
                  <p className="text-[15px] leading-[1.68] text-[#141916]">
                    {activeTurn.score.whatYouSaid}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#ECE9E1]/60 border-l-[3px] border-[#113D2E] flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-mono text-[12px] font-semibold text-[#113D2E]">
                    <span>QUOTED EVIDENCE</span>
                    {activeTurn.score.evidenceVerified ? <span>✓ Verified</span> : null}
                  </div>
                  <p className="text-[14px] leading-[1.68] text-[#141916]">
                    &ldquo;{activeTurn.score.quotedEvidence}&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#9E5316]">
                    WHAT TO ADD
                  </div>
                  <p className="text-[15px] leading-[1.68] text-[#141916]">
                    {activeTurn.score.whatToAdd}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#E4EEE9] flex flex-col gap-1.5">
                  <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                    TRY SAYING
                  </div>
                  <p className="text-[14px] leading-[1.68] text-[#141916]">
                    &ldquo;{activeTurn.score.trySaying}&rdquo;
                  </p>
                </div>
              </div>

              {/* Inline Annotated Transcript & Concept Coverage Diagnostics */}
              {activeTurn.answerText.trim() ? (
                <div className="md:col-span-2 pt-5 border-t border-[#141916]/[0.09] flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                      NLP ANNOTATED TRANSCRIPT &amp; DELIVERY TELEMETRY
                    </div>
                    {activeDelivery ? (
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#4C544F]">
                        <span>
                          Words: <strong className="text-[#141916]">{activeDelivery.wordCount}</strong>
                        </span>
                        <span>
                          Domain terms:{" "}
                          <strong className="text-[#113D2E]">{activeDelivery.technicalTermCount}</strong>
                        </span>
                        <span>
                          Fillers:{" "}
                          <strong
                            className={
                              activeDelivery.fillerCount > 0 ? "text-[#9E5316]" : "text-[#113D2E]"
                            }
                          >
                            {activeDelivery.fillerCount}
                          </strong>
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="p-4 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] text-[15px] leading-[1.85] text-[#141916]">
                    {activeSegments.map((seg, i) =>
                      seg.kind === "concept" ? (
                        <span
                          key={i}
                          title="Matched technical concept"
                          className="px-1 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-medium"
                        >
                          {seg.text}
                        </span>
                      ) : seg.kind === "filler" ? (
                        <span
                          key={i}
                          title="Filler / hedging word"
                          className="px-1 py-0.5 rounded bg-[#FEF3C7] text-[#9E5316] underline decoration-dotted"
                        >
                          {seg.text}
                        </span>
                      ) : (
                        <span key={i}>{seg.text}</span>
                      )
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#4C544F]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#E4EEE9] border border-[#113D2E]/40 inline-block" />
                      Matched technical term
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#FEF3C7] border border-[#D97706]/40 inline-block" />
                      Filler / hedging word
                    </span>
                  </div>

                  {activeCoverage.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {activeCoverage.map((cov, idx) => (
                        <span
                          key={idx}
                          className={`px-3 py-1.5 rounded-lg border text-[12px] font-medium ${
                            cov.status === "hit"
                              ? "bg-[#E4EEE9] border-[#113D2E]/40 text-[#113D2E]"
                              : cov.status === "partial"
                              ? "bg-[#F8F1E7] border-[#D97706]/50 text-[#9E5316]"
                              : "bg-white border-[#141916]/[0.12] text-[#4C544F]"
                          }`}
                        >
                          <span className="font-mono font-semibold mr-1.5">
                            {cov.status === "hit" ? "✓ HIT" : cov.status === "partial" ? "◐ PARTIAL" : "○ MISSED"}
                          </span>
                          {cov.keyPoint}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-[15px] text-[#4C544F]">
                This answer has not been scored yet. Click below to retry evaluation.
              </p>
              <button
                type="button"
                onClick={() => handleRetry(activeTurn.id)}
                disabled={retrying}
                className="px-4 py-2.5 rounded-lg bg-[#113D2E] text-white text-[13px] font-semibold w-fit cursor-pointer"
              >
                Retry scoring
              </button>
            </div>
          )}
        </section>
      ) : null}

      {/* Recommended Next Step */}
      <div className="no-print p-6 md:p-7 rounded-2xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            RECOMMENDED NEXT STEP
          </div>
          <div className="text-[16px] font-semibold text-[#141916]">
            Strengthen {lowestAxis ? `${lowestAxis[0]} (${lowestAxis[1]}/5)` : subjectName} — Revise{" "}
            {subjectName} concepts &amp; worked examples
          </div>
        </div>
        <Link
          href={`/prepare/${subjectSlug}`}
          className="px-5 py-3 rounded-lg bg-[#113D2E] hover:bg-[#0B2B20] text-white text-[14px] font-semibold text-center shrink-0"
        >
          Open {subjectName} Prepare →
        </Link>
      </div>
    </div>
  );
}
