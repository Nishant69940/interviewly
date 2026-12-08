"use client";

import { useState, useMemo } from "react";
import { Bookmark, CheckCircle2, Lightbulb, Search } from "lucide-react";

interface PracticeQuestion {
  id: string;
  subjectSlug: string;
  subjectName: string;
  difficulty: string;
  prompt: string;
  modelAnswer: string;
  keyPoints: string[];
  mastered: boolean;
  bookmarked: boolean;
}

interface PracticeEvaluation {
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
  latencyMs: number;
}

function isIncidentPrompt(prompt: string): boolean {
  return prompt.startsWith("[Incident]");
}

function cleanPromptText(prompt: string): string {
  return prompt.replace(/^\[Incident\]\s*/i, "");
}

export function PracticeSession({
  questions: initialQuestions,
  subjects,
  initialSubject,
}: {
  questions: PracticeQuestion[];
  subjects: { slug: string; name: string }[];
  initialSubject: string;
}) {
  const [items, setItems] = useState<PracticeQuestion[]>(initialQuestions);
  const [selectedSubject, setSelectedSubject] = useState(initialSubject);
  const [difficultyFilter, setDifficultyFilter] = useState<"ALL" | "EASY" | "MEDIUM" | "HARD">("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "INCIDENTS" | "UNMASTERED" | "BOOKMARKED" | "MASTERED"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeId, setActiveId] = useState<string>(initialQuestions[0]?.id ?? "");

  const [notes, setNotes] = useState("");
  const [hintsShown, setHintsShown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [checkingAi, setCheckingAi] = useState(false);
  const [aiError, setAiError] = useState("");
  const [evaluation, setEvaluation] = useState<PracticeEvaluation | null>(null);
  const [savingProgress, setSavingProgress] = useState(false);

  const pool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedSubject !== "all" && item.subjectSlug !== selectedSubject) return false;
      if (difficultyFilter !== "ALL" && item.difficulty !== difficultyFilter) return false;
      if (statusFilter === "INCIDENTS" && !isIncidentPrompt(item.prompt)) return false;
      if (statusFilter === "MASTERED" && !item.mastered) return false;
      if (statusFilter === "UNMASTERED" && item.mastered) return false;
      if (statusFilter === "BOOKMARKED" && !item.bookmarked) return false;
      if (
        q &&
        !item.prompt.toLowerCase().includes(q) &&
        !item.subjectName.toLowerCase().includes(q) &&
        !item.keyPoints.some((kp) => kp.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedSubject, difficultyFilter, statusFilter, searchQuery]);

  const activeIdx = Math.max(
    0,
    pool.findIndex((q) => q.id === activeId)
  );
  const current = pool[activeIdx] || pool[0] || null;

  const totalMastered = useMemo(() => items.filter((i) => i.mastered).length, [items]);
  const totalBookmarked = useMemo(() => items.filter((i) => i.bookmarked).length, [items]);
  const masteryPct = items.length > 0 ? Math.round((totalMastered / items.length) * 100) : 0;

  function selectQuestion(id: string) {
    setActiveId(id);
    setNotes("");
    setHintsShown(0);
    setRevealed(false);
    setEvaluation(null);
    setAiError("");
  }

  function stepQuestion(delta: number) {
    if (pool.length === 0) return;
    const nextIdx = (activeIdx + delta + pool.length) % pool.length;
    selectQuestion(pool[nextIdx].id);
  }

  async function toggleProgress(field: "mastered" | "bookmarked") {
    if (!current || savingProgress) return;
    const nextValue = !current[field];
    setSavingProgress(true);
    // Optimistic update
    setItems((prev) =>
      prev.map((q) => (q.id === current.id ? { ...q, [field]: nextValue } : q))
    );
    try {
      await fetch("/api/practice/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.id,
          [field]: nextValue,
        }),
      });
    } catch {
      // Revert on network failure
      setItems((prev) =>
        prev.map((q) => (q.id === current.id ? { ...q, [field]: !nextValue } : q))
      );
    } finally {
      setSavingProgress(false);
    }
  }

  async function handleCheckWithAi() {
    if (!current) return;
    if (notes.trim().length < 10) {
      setAiError("Write a short explanation (at least 10 characters) before checking with AI.");
      return;
    }
    setCheckingAi(true);
    setAiError("");
    try {
      const res = await fetch("/api/practice/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.id,
          answerText: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Could not evaluate answer.");
        return;
      }
      setEvaluation(data.evaluation);
    } catch {
      setAiError("Network error while checking answer.");
    } finally {
      setCheckingAi(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Mastery & Filter Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#141916]/[0.12]">
        <div className="flex flex-col gap-1.5">
          <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E]">
            PRACTICE WORKBENCH · {items.length} CURATED QUESTIONS
          </div>
          <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            Drill core CS interview questions
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="px-5 py-3 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex items-center gap-4 shadow-xs">
            <div className="flex flex-col gap-1 min-w-[140px]">
              <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-[#141916]">
                <span>MASTERED</span>
                <span className="text-[#113D2E] tabular-nums">
                  {totalMastered} / {items.length} ({masteryPct}%)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#ECE9E1] overflow-hidden">
                <div className="h-full bg-[#113D2E] transition-all" style={{ width: `${masteryPct}%` }} />
              </div>
            </div>
            <div className="h-7 w-[1px] bg-[#141916]/[0.12]" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-[#4C544F]">BOOKMARKED</span>
              <span className="font-mono text-[14px] font-semibold text-[#9E5316] tabular-nums">{totalBookmarked}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSubject("all")}
            className={`px-4 py-2 text-[13px] font-medium cursor-pointer ${
              selectedSubject === "all" ? "chip-editorial-active" : "chip-editorial"
            }`}
          >
            All ({items.length})
          </button>
          {subjects.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => setSelectedSubject(s.slug)}
              className={`px-4 py-2 text-[13px] font-medium cursor-pointer ${
                selectedSubject === s.slug ? "chip-editorial-active" : "chip-editorial"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center gap-3">
          <label className="flex items-center gap-2.5 flex-1 min-w-[240px] px-4 py-2.5 rounded-full bg-[#FCFBFA] border border-[#141916]/[0.14] focus-within:border-[#113D2E] shadow-[inset_0_1px_0_#FFFFFF,0_1px_2px_rgba(20,25,22,0.04)] transition-colors">
            <Search className="w-4 h-4 text-[#4C544F] shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions or keywords (Deadlock, BCNF, JWT…)"
              className="w-full bg-transparent text-[13.5px] text-[#141916] placeholder:text-[#6B756F] focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Bespoke Recessed Difficulty Segmented Control */}
            <div
              role="group"
              aria-label="Filter by difficulty"
              className="segmented-track inline-flex items-center gap-0.5"
            >
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "EASY", label: "Easy" },
                  { id: "MEDIUM", label: "Medium" },
                  { id: "HARD", label: "Hard" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDifficultyFilter(opt.id)}
                  className={`px-3 py-1.5 text-[12px] cursor-pointer whitespace-nowrap ${
                    difficultyFilter === opt.id ? "segmented-option-active" : "segmented-option"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Bespoke Recessed Mastery Status Segmented Control */}
            <div
              role="group"
              aria-label="Filter by mastery status"
              className="segmented-track inline-flex items-center gap-0.5"
            >
              {(
                [
                  { id: "ALL", label: `All (${pool.length})` },
                  { id: "INCIDENTS", label: "Incidents" },
                  { id: "UNMASTERED", label: "To do" },
                  { id: "BOOKMARKED", label: "Saved" },
                  { id: "MASTERED", label: "Mastered" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`px-3 py-1.5 text-[12px] cursor-pointer whitespace-nowrap tabular-nums ${
                    statusFilter === opt.id ? "segmented-option-active" : "segmented-option"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {!current ? (
        <div className="p-12 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] text-center flex flex-col items-center gap-3.5">
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="opacity-80">
            <circle cx="22" cy="22" r="18" stroke="#141916" strokeOpacity="0.16" strokeWidth="1" />
            <circle cx="22" cy="22" r="10" stroke="#113D2E" strokeOpacity="0.45" strokeWidth="1" />
            <line x1="22" y1="2" x2="22" y2="42" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
            <line x1="2" y1="22" x2="42" y2="22" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="22" cy="22" r="2.5" fill="#C27A34" />
          </svg>
          <div className="font-editorial text-[24px] text-[#141916]">
            No questions match your current filters
          </div>
          <p className="text-[14px] text-[#4C544F]">
            Broaden your difficulty, status, or keyword filter to see all {items.length} placement prompts.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSubject("all");
              setDifficultyFilter("ALL");
              setStatusFilter("ALL");
              setSearchQuery("");
            }}
            className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-7 items-start">
          {/* Left Question Navigator List */}
          <aside className="w-full lg:w-[340px] shrink-0 border border-[#141916]/[0.12] rounded-xl overflow-hidden bg-white">
            <div className="px-4 py-3 bg-[#ECE9E1]/60 border-b border-[#141916]/[0.12] flex items-center justify-between font-mono text-[11px] font-semibold text-[#4C544F]">
              <span>QUESTION BANK ({pool.length} SHOWN)</span>
              <span>CLICK TO JUMP</span>
            </div>
            <div className="max-h-[300px] lg:max-h-[680px] overflow-y-auto divide-y divide-[#141916]/[0.09]">
              {pool.map((q, idx) => {
                const isSelected = q.id === current.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => selectQuestion(q.id)}
                    className={`w-full text-left px-4 py-3.5 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#ECE9E1]/60 border-l-[3px] border-l-[#113D2E]"
                        : "bg-white hover:bg-[#FCFBFA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#4C544F] inline-flex items-center gap-1.5 flex-wrap">
                        <span>
                          #{idx + 1} · {q.subjectSlug.toUpperCase()} · {q.difficulty}
                        </span>
                        {isIncidentPrompt(q.prompt) ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#F8F1E7] border border-[#D48A3B]/45 text-[#9E5316] text-[9.5px] font-semibold tracking-[0.04em]">
                            INCIDENT
                          </span>
                        ) : null}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {q.bookmarked ? (
                          <Bookmark className="w-3.5 h-3.5 text-[#9E5316] fill-[#B45309]" />
                        ) : null}
                        {q.mastered ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#113D2E]" />
                        ) : null}
                      </div>
                    </div>
                    <p
                      className={`text-[13px] leading-snug line-clamp-2 ${
                        isSelected ? "font-semibold text-[#141916]" : "text-[#4C544F]"
                      }`}
                    >
                      {cleanPromptText(q.prompt)}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Active Drill Workspace */}
          <div className="flex-1 w-full flex flex-col gap-6">
            {/* Active Question Header & Persistence Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono px-2.5 py-1 rounded bg-[#E4EEE9] text-[#113D2E] text-[11px] font-semibold uppercase">
                  {current.subjectName}
                </span>
                <span
                  className={`font-mono px-2.5 py-1 rounded text-[11px] font-semibold ${
                    current.difficulty === "HARD"
                      ? "bg-[#FEF2F2] text-[#B91C1C]"
                      : current.difficulty === "MEDIUM"
                      ? "bg-[#F8F1E7] text-[#9E5316]"
                      : "bg-[#ECE9E1]/60 text-[#4C544F]"
                  }`}
                >
                  {current.difficulty}
                </span>
                {isIncidentPrompt(current.prompt) ? (
                  <span className="font-mono px-2.5 py-1 rounded bg-[#F8F1E7] border border-[#D48A3B]/45 text-[#9E5316] text-[11px] font-semibold">
                    PRODUCTION INCIDENT
                  </span>
                ) : null}
                <span className="font-mono text-[12px] text-[#4C544F]">
                  QUESTION {activeIdx + 1} OF {pool.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleProgress("bookmarked")}
                  disabled={savingProgress}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-all ${
                    current.bookmarked
                      ? "bg-[#F8F1E7] border border-[#D48A3B] text-[#9E5316] font-semibold shadow-xs"
                      : "btn-editorial-secondary"
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${current.bookmarked ? "fill-[#9E5316] text-[#9E5316]" : ""}`}
                  />
                  <span>{current.bookmarked ? "Bookmarked" : "Bookmark"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleProgress("mastered")}
                  disabled={savingProgress}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-all ${
                    current.mastered
                      ? "chip-editorial-active"
                      : "btn-editorial-secondary"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{current.mastered ? "Mastered" : "Mark mastered"}</span>
                </button>
              </div>
            </div>

            {/* Prompt Box */}
            <div className="p-6 md:p-7 rounded-2xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-3">
              <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#4C544F]">
                {isIncidentPrompt(current.prompt)
                  ? "PRODUCTION INCIDENT · DIAGNOSE & FIX"
                  : "INTERVIEW PROMPT"}
              </div>
              <h2 className="text-[20px] md:text-[23px] font-semibold leading-[1.45] text-[#141916]">
                {cleanPromptText(current.prompt)}
              </h2>

              {/* Progressive Hints */}
              {current.keyPoints.length > 0 ? (
                <div className="pt-2 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    {hintsShown < Math.min(2, current.keyPoints.length) ? (
                      <button
                        type="button"
                        onClick={() => setHintsShown((h) => h + 1)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#113D2E] hover:underline cursor-pointer"
                      >
                        <Lightbulb className="w-4 h-4" />
                        <span>
                          {hintsShown === 0
                            ? "Need a hint? Reveal Clue 1"
                            : `Reveal Clue ${hintsShown + 1} of ${Math.min(2, current.keyPoints.length)}`}
                        </span>
                      </button>
                    ) : null}
                  </div>
                  {hintsShown > 0 ? (
                    <div className="p-3.5 rounded-lg bg-white border border-[#141916]/[0.12] flex flex-col gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-[#113D2E]">
                        PROGRESSIVE HINTS ({hintsShown}/{Math.min(2, current.keyPoints.length)})
                      </span>
                      {current.keyPoints.slice(0, hintsShown).map((kp, i) => (
                        <div key={i} className="text-[13px] text-[#141916]">
                          • Hint {i + 1}: Make sure you cover <strong>{kp}</strong>.
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Answer Input */}
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[12px] font-semibold text-[#4C544F]">
                STEP 1: WRITE YOUR EXPLANATION FIRST
              </span>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (aiError) setAiError("");
                }}
                placeholder="Explain the core definition, internal mechanism, and one trade-off — then check with AI rubric or reveal the model answer..."
                className="p-4 rounded-xl border border-[#141916]/[0.12] text-[15px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
              />
            </label>

            {aiError ? (
              <div role="alert" className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#B91C1C] text-[13px] text-[#B91C1C]">
                {aiError}
              </div>
            ) : null}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCheckWithAi}
                  disabled={checkingAi}
                  className="btn-editorial-primary px-6 py-3 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-60"
                >
                  {checkingAi ? "Evaluating..." : "Check with AI rubric"}
                </button>
                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  className="btn-editorial-secondary px-5 py-3 rounded-full text-[14px] font-medium cursor-pointer"
                >
                  {revealed ? "Hide model answer" : "Reveal model answer"}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepQuestion(-1)}
                  className="btn-editorial-secondary px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={() => stepQuestion(1)}
                  className="btn-editorial-secondary px-4 py-2 rounded-full text-[13px] font-semibold text-[#113D2E] cursor-pointer"
                >
                  Next →
                </button>
              </div>
            </div>

            {/* Instant AI Rubric Feedback Card */}
            {evaluation ? (
              <section className="p-6 md:p-7 rounded-2xl bg-white border-[1.5px] border-[#113D2E] flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141916]/[0.12]">
                  <div className="flex flex-col gap-0.5">
                    <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                      INSTANT AI RUBRIC FEEDBACK · {evaluation.latencyMs} MS
                    </div>
                    <div className="text-[13px] text-[#4C544F]">
                      Practice feedback, not a hiring prediction.
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[32px] font-semibold text-[#113D2E] leading-none">
                      {evaluation.weightedTotal}
                    </span>
                    <span className="font-mono text-[14px] text-[#4C544F]">/ 100</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    ["Correctness (40%)", evaluation.correctness],
                    ["Depth (25%)", evaluation.depth],
                    ["Relevance (20%)", evaluation.relevance],
                    ["Clarity (15%)", evaluation.clarity],
                  ].map(([label, score]) => (
                    <div
                      key={String(label)}
                      className="p-3 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-1"
                    >
                      <span className="text-[12px] text-[#4C544F]">{label}</span>
                      <span className="font-mono text-[16px] font-semibold text-[#141916]">
                        {score} / 5
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-2">
                    <div className="font-mono text-[11px] font-semibold text-[#113D2E]">
                      WHAT YOU SAID
                    </div>
                    <p className="text-[14px] leading-relaxed text-[#141916]">{evaluation.whatYouSaid}</p>
                    {evaluation.quotedEvidence ? (
                      <div className="pt-2 border-t border-[#141916]/[0.12] flex flex-col gap-1">
                        <span className="font-mono text-[11px] font-semibold text-[#4C544F]">
                          QUOTED EVIDENCE {evaluation.evidenceVerified ? "· VERIFIED" : ""}
                        </span>
                        <p className="text-[13px] italic text-[#4C544F]">
                          &ldquo;{evaluation.quotedEvidence}&rdquo;
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8F1E7] border border-[#F59E0B] flex flex-col gap-2">
                    <div className="font-mono text-[11px] font-semibold text-[#9E5316]">
                      WHAT TO ADD
                    </div>
                    <p className="text-[14px] leading-relaxed text-[#141916]">{evaluation.whatToAdd}</p>
                    <div className="pt-2 border-t border-[#F59E0B]/30 flex flex-col gap-1">
                      <span className="font-mono text-[11px] font-semibold text-[#9E5316]">
                        TRY SAYING
                      </span>
                      <p className="text-[13px] text-[#141916]">{evaluation.trySaying}</p>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Revealed Model Answer + Weak vs Strong Guide */}
            {revealed ? (
              <div className="p-6 md:p-7 rounded-2xl bg-[#E4EEE9] border border-[#113D2E] flex flex-col gap-4">
                <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                  STRONG INTERVIEW MODEL ANSWER (REVEALED)
                </div>
                <p className="text-[15px] leading-[1.75] text-[#141916]">{current.modelAnswer}</p>

                {current.keyPoints.length > 0 ? (
                  <div className="pt-3.5 border-t border-[#113D2E]/20 flex flex-col gap-2">
                    <div className="font-mono text-[12px] font-semibold text-[#113D2E]">
                      RUBRIC CHECKLIST (DID YOUR ANSWER HIT ALL {current.keyPoints.length}?)
                    </div>
                    {current.keyPoints.map((kp, i) => (
                      <div key={i} className="text-[14px] text-[#141916]">
                        ✓ {kp}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="p-4 rounded-xl bg-white/80 border border-[#113D2E]/25 text-[13px] leading-relaxed text-[#4C544F]">
                  <strong className="text-[#141916]">How interviewers separate a 3/5 from a 5/5 here:</strong>{" "}
                  A surface-level 3/5 stops at the textbook definition. A 5/5 explains <em>why</em> the mechanism works internally and explicitly states the trade-off (latency, RAM, write cost, or failure mode).
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
