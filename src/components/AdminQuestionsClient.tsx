"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Search, Check, Trash2, X } from "lucide-react";

interface QuestionRow {
  id: string;
  subjectId: string;
  subjectName: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  prompt: string;
  modelAnswer: string;
  keyPoints: string[];
}

const DIFF_LABELS: Record<"ALL" | "EASY" | "MEDIUM" | "HARD", string> = {
  ALL: "All",
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

function difficultyPillClass(diff: "EASY" | "MEDIUM" | "HARD"): string {
  if (diff === "EASY") return "bg-[#E4EEE9] text-[#113D2E] border-[#113D2E]/20";
  if (diff === "HARD") return "bg-[#F8F1E7] text-[#9E5316] border-[#D48A3B]/45";
  return "bg-[#ECE9E1]/80 text-[#4C544F] border-[#141916]/[0.12]";
}

export function AdminQuestionsClient({
  initialQuestions,
  subjects,
}: {
  initialQuestions: QuestionRow[];
  subjects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [diffFilter, setDiffFilter] = useState<"ALL" | "EASY" | "MEDIUM" | "HARD">("ALL");
  const [visibleCount, setVisibleCount] = useState(14);

  const [editingId, setEditingId] = useState<string | null>(initialQuestions[0]?.id ?? null);
  const [subjectId, setSubjectId] = useState(initialQuestions[0]?.subjectId ?? subjects[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    initialQuestions[0]?.difficulty ?? "MEDIUM"
  );
  const [prompt, setPrompt] = useState(initialQuestions[0]?.prompt ?? "");
  const [modelAnswer, setModelAnswer] = useState(initialQuestions[0]?.modelAnswer ?? "");
  const [keyPointsText, setKeyPointsText] = useState(
    initialQuestions[0]?.keyPoints.join("\n") ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [csvText, setCsvText] = useState(
    'subject_slug,difficulty,prompt,model_answer,key_points\ndbms,MEDIUM,"What is an Index Scan vs Sequential Scan in PostgreSQL?","Sequential Scan reads every table page; Index Scan traverses a B+ Tree to fetch matching TIDs when selectivity is high.","Selectivity threshold|Random vs sequential I/O"'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialQuestions.filter((row) => {
      if (subjectFilter !== "ALL" && row.subjectId !== subjectFilter) return false;
      if (diffFilter !== "ALL" && row.difficulty !== diffFilter) return false;
      if (q && !row.prompt.toLowerCase().includes(q) && !row.subjectName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [initialQuestions, search, subjectFilter, diffFilter]);

  function selectRow(row: QuestionRow) {
    setEditingId(row.id);
    setSubjectId(row.subjectId);
    setDifficulty(row.difficulty);
    setPrompt(row.prompt);
    setModelAnswer(row.modelAnswer);
    setKeyPointsText(row.keyPoints.join("\n"));
    setFeedback("");
    setConfirmDelete(false);
  }

  function startNew() {
    setEditingId(null);
    setSubjectId(subjects[0]?.id ?? "");
    setDifficulty("MEDIUM");
    setPrompt("");
    setModelAnswer("");
    setKeyPointsText("");
    setFeedback("");
    setConfirmDelete(false);
  }

  async function handleDelete() {
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/questions?id=${encodeURIComponent(editingId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedback("Question deleted from bank.");
        setConfirmDelete(false);
        startNew();
        router.refresh();
      } else {
        const d = await res.json().catch(() => ({}));
        setFeedback(`Error: ${d.error || "Could not delete question."}`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCsvImport() {
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "CSV import failed."}`);
        return;
      }
      setFeedback(
        `Imported ${data.imported} question(s).${
          data.skipped?.length ? ` Skipped: ${data.skipped.join("; ")}` : ""
        }`
      );
      setShowCsvImport(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");
    const keyPoints = keyPointsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/admin/questions", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          subjectId,
          difficulty,
          prompt,
          modelAnswer,
          keyPoints,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Could not save question."}`);
        return;
      }
      setFeedback(editingId ? "Question updated." : "New question added to bank.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const isErrorFeedback = feedback.startsWith("Error:");

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">
      {/* Left Column: Header, Filters & Question Ledger */}
      <div className="flex-1 w-full flex flex-col gap-6 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#141916]/[0.12]">
          <div className="flex flex-col gap-1.5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#113D2E]">
              QUESTION BANK · {initialQuestions.length} CURATED PROMPTS
            </div>
            <h1 className="font-editorial text-[36px] md:text-[42px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Manage Questions
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCsvImport((v) => !v)}
              className="btn-editorial-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
            >
              {showCsvImport ? <X className="w-3.5 h-3.5 text-[#113D2E]" /> : <Upload className="w-3.5 h-3.5 text-[#113D2E]" />}
              <span>{showCsvImport ? "Close CSV import" : "Bulk CSV import"}</span>
            </button>
            <button
              type="button"
              onClick={startNew}
              className="btn-editorial-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New question</span>
            </button>
          </div>
        </div>

        {/* Bulk CSV Import Drawer */}
        {showCsvImport ? (
          <div className="p-6 rounded-2xl bg-[#FCFBFA] border border-[#113D2E]/35 shadow-[0_8px_24px_-12px_rgba(17,61,46,0.16)] flex flex-col gap-3.5 animate-enter">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[11px] font-semibold tracking-[0.07em] text-[#113D2E]">
                BULK CSV IMPORT
              </div>
              <span className="font-mono text-[11px] text-[#4C544F]">
                Columns: subject_slug, difficulty, prompt, model_answer, key_points (pipe-separated)
              </span>
            </div>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="font-mono p-3.5 rounded-xl bg-[#F5F3EE] border border-[#141916]/[0.12] text-[12px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11.5px] text-[#4C544F]">
                Valid slugs: dbms, os, cn, oops, dsa, frontend, lld
              </span>
              <button
                type="button"
                onClick={handleCsvImport}
                disabled={saving}
                className="btn-editorial-primary px-5 py-2 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-50"
              >
                {saving ? "Importing..." : "Import rows"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Editorial Filter Console */}
        <div className="p-4 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#4C544F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search question prompts or subjects..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F5F3EE] border border-[#141916]/[0.11] text-[13.5px] text-[#141916] placeholder:text-[#4C544F]/75 focus:outline-none focus:border-[#113D2E]"
              />
            </div>

            <div className="segmented-track inline-flex items-center gap-0.5" role="group" aria-label="Filter by difficulty">
              {(["ALL", "EASY", "MEDIUM", "HARD"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDiffFilter(level)}
                  className={`px-3.5 py-1.5 text-[12px] cursor-pointer ${
                    diffFilter === level ? "segmented-option-active" : "segmented-option"
                  }`}
                >
                  {DIFF_LABELS[level]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#141916]/[0.08]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSubjectFilter("ALL")}
                className={`px-3 py-1 text-[12px] cursor-pointer ${
                  subjectFilter === "ALL" ? "chip-editorial-active" : "chip-editorial"
                }`}
              >
                All subjects
              </button>
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubjectFilter(s.id)}
                  className={`px-3 py-1 text-[12px] cursor-pointer ${
                    subjectFilter === s.id ? "chip-editorial-active" : "chip-editorial"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#4C544F] tabular-nums">
              {filtered.length} MATCH{filtered.length === 1 ? "" : "ES"}
            </span>
          </div>
        </div>

        {/* Hairline Question Ledger */}
        <section className="rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="bg-[#ECE9E1]/65 border-b border-[#141916]/[0.12] font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
                <th className="py-3.5 px-5">QUESTION PROMPT</th>
                <th className="py-3.5 px-4 w-[160px]">SUBJECT</th>
                <th className="py-3.5 px-4 w-[110px]">LEVEL</th>
                <th className="py-3.5 px-5 w-[90px] text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="text-[14px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 px-5 text-center text-[#4C544F]">
                    No questions match your current filter. Clear search or add a new prompt.
                  </td>
                </tr>
              ) : (
                filtered.slice(0, visibleCount).map((row) => {
                  const isSelected = row.id === editingId;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => selectRow(row)}
                      className={`border-b border-[#141916]/[0.09] last:border-b-0 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#EBF2EE]/75"
                          : "bg-[#FCFBFA] hover:bg-[#F5F3EE]/70"
                      }`}
                    >
                      <td className="py-3.5 px-5 font-medium text-[#141916] leading-snug">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                              isSelected ? "bg-[#113D2E]" : "bg-transparent"
                            }`}
                          />
                          <span>{row.prompt}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-[#4C544F]">{row.subjectName}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border font-mono text-[10.5px] font-semibold ${difficultyPillClass(
                            row.difficulty
                          )}`}
                        >
                          {row.difficulty}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectRow(row);
                          }}
                          className="font-mono text-[12px] font-semibold text-[#113D2E] hover:underline cursor-pointer"
                        >
                          {isSelected ? "Editing" : "Edit"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {filtered.length > visibleCount ? (
            <div className="p-3.5 border-t border-[#141916]/[0.09] bg-[#F5F3EE]/50 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 20)}
                className="btn-editorial-secondary px-4 py-1.5 rounded-full text-[12.5px] font-medium cursor-pointer"
              >
                Show more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {/* Right Column: Editorial Inspector / Editor Drawer */}
      <form
        onSubmit={handleSave}
        className="w-full lg:w-[440px] shrink-0 p-7 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] shadow-[0_8px_28px_-16px_rgba(20,25,22,0.12)] flex flex-col gap-4 lg:sticky lg:top-[90px]"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#141916]/[0.09]">
          <div>
            <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#113D2E]">
              {editingId ? "EDITOR INSPECTOR" : "NEW BANK ENTRY"}
            </div>
            <h2 className="font-editorial text-[24px] leading-tight text-[#141916]">
              {editingId ? "Edit Question" : "Create Question"}
            </h2>
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={startNew}
              className="font-mono text-[11px] font-semibold text-[#4C544F] hover:text-[#113D2E] cursor-pointer"
            >
              + New instead
            </button>
          ) : null}
        </div>

        {feedback ? (
          <div
            className={`p-3 rounded-xl border text-[13px] font-medium flex items-center gap-2 ${
              isErrorFeedback
                ? "bg-[#FEF2F2] border-[#B91C1C]/35 text-[#991B1B]"
                : "bg-[#E4EEE9] border-[#113D2E]/25 text-[#113D2E]"
            }`}
          >
            {!isErrorFeedback ? <Check className="w-3.5 h-3.5 shrink-0" /> : null}
            <span>{feedback}</span>
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            SUBJECT
          </span>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#F5F3EE] border border-[#141916]/[0.12] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            DIFFICULTY
          </span>
          <div className="segmented-track grid grid-cols-3 gap-0.5" role="group" aria-label="Question difficulty">
            {(["EASY", "MEDIUM", "HARD"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`py-1.5 text-[12.5px] cursor-pointer ${
                  difficulty === lvl ? "segmented-option-active" : "segmented-option"
                }`}
              >
                {DIFF_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            QUESTION PROMPT
          </span>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            placeholder="Write a concise, mechanism-level placement question..."
            className="p-3.5 rounded-xl bg-[#F5F3EE] border border-[#141916]/[0.12] text-[14px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            MODEL ANSWER
          </span>
          <textarea
            rows={3}
            value={modelAnswer}
            onChange={(e) => setModelAnswer(e.target.value)}
            required
            placeholder="Reference explanation covering mechanism and concrete trade-offs..."
            className="p-3.5 rounded-xl bg-[#F5F3EE] border border-[#141916]/[0.12] text-[14px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            EXPECTED KEY POINTS (ONE PER LINE)
          </span>
          <textarea
            rows={4}
            value={keyPointsText}
            onChange={(e) => setKeyPointsText(e.target.value)}
            required
            placeholder={"Core definition\nInternal mechanism\nLatency / memory trade-off"}
            className="p-3.5 rounded-xl bg-[#F5F3EE] border border-[#141916]/[0.12] text-[13.5px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
          />
        </label>

        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-editorial-primary py-3 px-5 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-60"
          >
            {saving ? "Saving..." : editingId ? "Save question changes" : "Create question"}
          </button>

          {editingId ? (
            !confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn-editorial-danger inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-[13px] font-medium cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete question</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/35 flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#991B1B] font-medium">Confirm delete?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="btn-editorial-secondary px-3 py-1.5 rounded-full text-[12px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="btn-editorial-danger-solid px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer"
                  >
                    Yes, delete
                  </button>
                </div>
              </div>
            )
          ) : null}
        </div>
      </form>
    </div>
  );
}
