"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, AlertTriangle } from "lucide-react";

type StudioMode = "sql" | "rubric";
type SqlVariant = "slow" | "indexed";
type RubricVariant = "vague" | "calibrated";

export function LandingInteractiveStudio() {
  const [mode, setMode] = useState<StudioMode>("sql");
  const [sqlVariant, setSqlVariant] = useState<SqlVariant>("indexed");
  const [rubricVariant, setRubricVariant] = useState<RubricVariant>("calibrated");

  return (
    <div className="border-t border-b border-[#141916]/[0.12] bg-[#ECE9E1]/55">
      <div className="max-w-[1280px] mx-auto px-6 md:px-12 py-20 md:py-28 flex flex-col gap-12">
        {/* Clean Editorial Header + Interactive Instrument Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex flex-col gap-3 max-w-[620px]">
            <h2 className="font-editorial text-[36px] md:text-[48px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
              Two instruments you can feel before signing in.
            </h2>
            <p className="text-[16px] leading-[1.68] text-[#4C544F] max-w-[54ch]">
              Toggle between a slow query and a B-Tree index scan, or compare how the rubric grades a vague answer against a calibrated one.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Interactive studio preview switcher"
            className="segmented-track inline-flex gap-1 w-fit shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "sql"}
              onClick={() => setMode("sql")}
              className={`px-4 py-2 text-[13px] cursor-pointer ${
                mode === "sql" ? "segmented-option-active" : "segmented-option"
              }`}
            >
              SQL Query-Plan Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "rubric"}
              onClick={() => setMode("rubric")}
              className={`px-4 py-2 text-[13px] cursor-pointer ${
                mode === "rubric" ? "segmented-option-active" : "segmented-option"
              }`}
            >
              Rubric Calibration
            </button>
          </div>
        </div>

        {/* Instrument Surface */}
        {mode === "sql" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Interactive Controls & Explanation */}
            <div className="lg:col-span-4 flex flex-col gap-6 pt-1">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#4C544F]">
                  CHALLENGE #11 · QUERY OPTIMIZATION
                </span>
                <h3 className="font-editorial text-[26px] leading-[1.2] text-[#141916]">
                  Fix the non-SARGable full table scan.
                </h3>
                <p className="text-[14px] leading-[1.7] text-[#4C544F]">
                  Both queries return the exact same four CSE students. Wrapping an indexed column in{" "}
                  <code className="font-mono text-[12px] text-[#141916]">UPPER()</code> blinds the B-Tree planner and forces a full scan.
                </p>
              </div>

              <div className="flex flex-col border-t border-[#141916]/[0.12]">
                <button
                  type="button"
                  onClick={() => setSqlVariant("slow")}
                  className={`py-4 px-3.5 text-left border-b border-[#141916]/[0.12] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    sqlVariant === "slow" ? "bg-[#F8F1E7]" : "hover:bg-[#FCFBFA]/60"
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-[#141916]">
                      1. Starter query (wrapped column)
                    </span>
                    <span className="font-mono text-[11px] text-[#9E5316]">
                      SCAN students · Full table scan
                    </span>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      sqlVariant === "slow" ? "bg-[#9E5316]" : "bg-[#141916]/15"
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setSqlVariant("indexed")}
                  className={`py-4 px-3.5 text-left border-b border-[#141916]/[0.12] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    sqlVariant === "indexed" ? "bg-[#E4EEE9]" : "hover:bg-[#FCFBFA]/60"
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-[#141916]">
                      2. SARGable rewrite (bare column)
                    </span>
                    <span className="font-mono text-[11px] text-[#113D2E]">
                      SEARCH USING INDEX idx_students_branch_cgpa
                    </span>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      sqlVariant === "indexed" ? "bg-[#113D2E]" : "bg-[#141916]/15"
                    }`}
                  />
                </button>
              </div>

              <Link
                href="/sql-lab"
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline w-fit"
              >
                <span>Open all 12 SQL challenges</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Right Dark Forest Charcoal Instrument */}
            <div className="lg:col-span-8 rounded-xl overflow-hidden bg-[#131815] border border-[#232D28] shadow-2xl">
              <div className="px-5 py-3.5 bg-[#1A211D] border-b border-[#27322C] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#9EB2A7]">
                    sql-studio / placement.db (read-only)
                  </span>
                </div>
                <span
                  className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded ${
                    sqlVariant === "indexed"
                      ? "bg-[#113D2E] text-[#A7F3D0]"
                      : "bg-[#3B2612] text-[#FDBA74]"
                  }`}
                >
                  {sqlVariant === "indexed" ? "0.02 ms · B-TREE INDEX" : "0.19 ms · FULL SCAN"}
                </span>
              </div>

              {/* Syntax Highlighted Code Block */}
              <div className="flex font-mono text-[13px] md:text-[14px] leading-[1.75]">
                <div
                  aria-hidden="true"
                  className="py-5 px-4 bg-[#101512] border-r border-[#212A25] text-[#55665D] text-right select-none"
                >
                  <div>1</div>
                  <div>2</div>
                  <div>3</div>
                  <div>4</div>
                  <div>5</div>
                </div>
                <pre className="p-5 overflow-x-auto text-[#E8F0EC] flex-1">
                  {sqlVariant === "slow" ? (
                    <code>
                      <span className="text-[#6B7A72] italic">-- Non-SARGable predicate disables the composite index</span>
                      {"\n"}
                      <span className="text-[#6EE7B7] font-semibold">SELECT</span> name, cgpa{"\n"}
                      <span className="text-[#6EE7B7] font-semibold">FROM</span> students{"\n"}
                      <span className="text-[#6EE7B7] font-semibold">WHERE</span>{" "}
                      <span className="text-[#93C5FD]">UPPER</span>(branch) ={" "}
                      <span className="text-[#FCD34D]">&apos;CSE&apos;</span>{" "}
                      <span className="text-[#6EE7B7] font-semibold">AND</span> cgpa &gt;={" "}
                      <span className="text-[#FDBA74]">8.5</span>
                      {"\n"}
                      <span className="text-[#6EE7B7] font-semibold">ORDER BY</span> cgpa{" "}
                      <span className="text-[#6EE7B7] font-semibold">DESC</span>;
                    </code>
                  ) : (
                    <code>
                      <span className="text-[#6B7A72] italic">-- Bare indexed column satisfies (branch, cgpa DESC)</span>
                      {"\n"}
                      <span className="text-[#6EE7B7] font-semibold">SELECT</span> name, cgpa{"\n"}
                      <span className="text-[#6EE7B7] font-semibold">FROM</span> students{"\n"}
                      <span className="text-[#6EE7B7] font-semibold">WHERE</span> branch ={" "}
                      <span className="text-[#FCD34D]">&apos;CSE&apos;</span>{" "}
                      <span className="text-[#6EE7B7] font-semibold">AND</span> cgpa &gt;={" "}
                      <span className="text-[#FDBA74]">8.5</span>
                      {"\n"}
                      <span className="text-[#6EE7B7] font-semibold">ORDER BY</span> cgpa{" "}
                      <span className="text-[#6EE7B7] font-semibold">DESC</span>;
                    </code>
                  )}
                </pre>
              </div>

              {/* Live Query Plan Diagnostic Bar */}
              <div className="px-5 py-4 bg-[#18201C] border-t border-[#27322C] flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-[#8FA398]">EXPLAIN QUERY PLAN</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      sqlVariant === "indexed" ? "text-[#6EE7B7]" : "text-[#FDBA74]"
                    }`}
                  >
                    {sqlVariant === "indexed" ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Optimization passed</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Rows match, but full scan rejected</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="font-mono text-[12px] leading-relaxed text-[#D8E5DE]">
                  {sqlVariant === "indexed" ? (
                    <div>[4] SEARCH students USING INDEX idx_students_branch_cgpa (branch=? AND cgpa&gt;?)</div>
                  ) : (
                    <>
                      <div>[3] SCAN students</div>
                      <div className="text-[#FDBA74]">[17] USE TEMP B-TREE FOR ORDER BY</div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Toggle Column */}
            <div className="lg:col-span-4 flex flex-col gap-6 pt-1">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#4C544F]">
                  DBMS · TURN 2 OF 5
                </span>
                <h3 className="font-editorial text-[26px] leading-[1.2] text-[#141916]">
                  How does a B+ Tree make range queries faster than a hash index?
                </h3>
                <p className="text-[14px] leading-[1.7] text-[#4C544F]">
                  Every score is computed deterministically on the server from four axes, anchored to an exact quote verified in the transcript.
                </p>
              </div>

              <div className="flex flex-col border-t border-[#141916]/[0.12]">
                <button
                  type="button"
                  onClick={() => setRubricVariant("vague")}
                  className={`py-4 px-3.5 text-left border-b border-[#141916]/[0.12] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    rubricVariant === "vague" ? "bg-[#F8F1E7]" : "hover:bg-[#FCFBFA]/60"
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-[#141916]">
                      1. Unstructured spoken answer
                    </span>
                    <span className="font-mono text-[11px] text-[#9E5316] tabular-nums">
                      52 / 100 · 1 of 3 concepts · 3 fillers
                    </span>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      rubricVariant === "vague" ? "bg-[#9E5316]" : "bg-[#141916]/15"
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setRubricVariant("calibrated")}
                  className={`py-4 px-3.5 text-left border-b border-[#141916]/[0.12] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    rubricVariant === "calibrated" ? "bg-[#E4EEE9]" : "hover:bg-[#FCFBFA]/60"
                  }`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-[#141916]">
                      2. Calibrated architectural answer
                    </span>
                    <span className="font-mono text-[11px] text-[#113D2E] tabular-nums">
                      88 / 100 · 3 of 3 concepts · 0 fillers
                    </span>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      rubricVariant === "calibrated" ? "bg-[#113D2E]" : "bg-[#141916]/15"
                    }`}
                  />
                </button>
              </div>

              <Link
                href="/mock"
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline w-fit"
              >
                <span>Configure a timed mock round</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Right Editorial Paper Debrief Sheet */}
            <div className="lg:col-span-8 bg-[#FCFBFA] border border-[#141916]/[0.12] rounded-xl p-7 md:p-9 flex flex-col gap-7 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-[#141916]/[0.1]">
                <div className="flex items-baseline gap-2.5">
                  <span
                    className={`font-editorial text-[52px] leading-none tabular-nums ${
                      rubricVariant === "calibrated" ? "text-[#113D2E]" : "text-[#9E5316]"
                    }`}
                  >
                    {rubricVariant === "calibrated" ? "88" : "52"}
                  </span>
                  <span className="font-mono text-[14px] text-[#4C544F]">/ 100</span>
                </div>
                <span className="font-mono text-[11px] text-[#4C544F] tabular-nums">
                  {rubricVariant === "calibrated"
                    ? "C 5/5 · D 4/5 · R 5/5 · Cl 4/5"
                    : "C 3/5 · D 2/5 · R 3/5 · Cl 2/5"}
                </span>
              </div>

              {/* Annotated Transcript */}
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[11px] text-[#4C544F]">
                  ANNOTATED TRANSCRIPT · VERIFIED QUOTE
                </span>
                {rubricVariant === "calibrated" ? (
                  <p className="text-[16px] leading-[1.78] text-[#141916]">
                    &ldquo;A B+ Tree stores only routing keys in internal nodes, keeping{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-medium">
                      high fan-out
                    </mark>{" "}
                    and disk height to three or four reads. Once it reaches the first key, it{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-medium">
                      scans linked leaf pages sequentially
                    </mark>{" "}
                    without re-traversing the root, whereas a hash index only supports{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-medium">
                      exact equality
                    </mark>
                    .&rdquo;
                  </p>
                ) : (
                  <p className="text-[16px] leading-[1.78] text-[#141916]">
                    &ldquo;
                    <mark className="px-1 py-0.5 rounded bg-[#F8F1E7] text-[#9E5316]">Um</mark>,{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#F8F1E7] text-[#9E5316]">basically</mark> a B+ Tree keeps data in sorted order so range queries are{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#F8F1E7] text-[#9E5316]">like</mark> faster, whereas{" "}
                    <mark className="px-1 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-medium">
                      hash indexes only work for equality
                    </mark>
                    .&rdquo;
                  </p>
                )}
              </div>

              {/* Actionable Feedback Line */}
              <div className="pt-5 border-t border-[#141916]/[0.1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[14px] text-[#4C544F] max-w-[56ch]">
                  {rubricVariant === "calibrated"
                    ? "Strong explanation: all three core mechanisms covered with zero filler drift. Add write-amplification trade-offs to push depth to 5/5."
                    : "Missing mechanisms: explain internal node fan-out (disk I/O depth) and doubly-linked leaf page scans instead of stopping at 'sorted order'."}
                </p>
                <span className="font-mono text-[11px] text-[#4C544F] shrink-0">
                  Practice feedback, not a hiring prediction.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
