"use client";

import { useState, useMemo, useEffect, type ReactNode } from "react";
import { Play, RotateCcw, Database, CheckCircle2, Lightbulb, Sparkles, Terminal, Zap } from "lucide-react";
import type { SqlChallenge, SqlTableSchema } from "@/lib/sql-catalog";
import type { SqlExecutionOutput } from "@/lib/sql-sandbox";

const SQL_KEYWORDS = new Set([
  "SELECT", "FROM", "WHERE", "JOIN", "LEFT", "RIGHT", "INNER", "OUTER", "FULL", "CROSS",
  "ON", "GROUP", "BY", "HAVING", "ORDER", "ASC", "DESC", "LIMIT", "OFFSET", "WITH",
  "AS", "AND", "OR", "NOT", "IS", "NULL", "IN", "LIKE", "DISTINCT", "OVER", "PARTITION",
  "CASE", "WHEN", "THEN", "ELSE", "END", "UNION", "ALL", "EXISTS", "BETWEEN", "TRUE", "FALSE",
]);

const SQL_FUNCTIONS = new Set([
  "COUNT", "AVG", "SUM", "MIN", "MAX", "ROUND", "DENSE_RANK", "RANK", "ROW_NUMBER",
  "UPPER", "LOWER", "COALESCE", "LENGTH", "SUBSTR", "CAST", "ABS", "IFNULL",
]);

const SQL_TOKEN_REGEX =
  /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|[(),.;=<>!+\-*/|:%]+)/g;

function highlightSql(source: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  SQL_TOKEN_REGEX.lastIndex = 0;

  while ((match = SQL_TOKEN_REGEX.exec(source)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(source.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${match.index}-${token.length}`;

    if (token.startsWith("--") || token.startsWith("/*")) {
      nodes.push(
        <span key={key} className="text-[#7B8D84]">
          {token}
        </span>
      );
    } else if (token.startsWith("'")) {
      nodes.push(
        <span key={key} className="text-[#FCD34D]">
          {token}
        </span>
      );
    } else if (/^\d/.test(token)) {
      nodes.push(
        <span key={key} className="text-[#FDBA74]">
          {token}
        </span>
      );
    } else if (/^[A-Za-z_]/.test(token)) {
      const upper = token.toUpperCase();
      if (SQL_KEYWORDS.has(upper)) {
        nodes.push(
          <span key={key} className="text-[#6EE7B7]">
            {token}
          </span>
        );
      } else if (SQL_FUNCTIONS.has(upper)) {
        nodes.push(
          <span key={key} className="text-[#93C5FD]">
            {token}
          </span>
        );
      } else {
        nodes.push(
          <span key={key} className="text-[#E8F1EC]">
            {token}
          </span>
        );
      }
    } else {
      nodes.push(
        <span key={key} className="text-[#9FB0A7]">
          {token}
        </span>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < source.length) {
    nodes.push(source.slice(lastIndex));
  }

  if (source.length === 0 || source.endsWith("\n")) {
    nodes.push(" ");
  }

  return nodes;
}

export function SqlLabClient({
  challenges,
  schemaDocs,
  initialSolvedIds,
  initialChallengeId,
}: {
  challenges: SqlChallenge[];
  schemaDocs: SqlTableSchema[];
  initialSolvedIds: string[];
  initialChallengeId?: string;
}) {
  const initialChallenge =
    (initialChallengeId ? challenges.find((c) => c.id === initialChallengeId) : undefined) ||
    challenges[0];

  const [sidebarTab, setSidebarTab] = useState<"challenges" | "schema">("challenges");
  const [activeId, setActiveId] = useState<string>(initialChallenge?.id ?? "");
  const [sql, setSql] = useState<string>(
    initialChallenge?.starterSql ?? "SELECT * FROM students LIMIT 10;"
  );
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<(SqlExecutionOutput & { persisted?: boolean }) | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>(initialSolvedIds);

  const current = challenges.find((c) => c.id === activeId) || challenges[0];
  const highlightedNodes = useMemo(() => highlightSql(sql), [sql]);

  useEffect(() => {
    if (!initialChallengeId) return;
    const match = challenges.find((c) => c.id === initialChallengeId);
    if (match && match.id !== activeId) {
      setActiveId(match.id);
      setSql(match.starterSql);
      setOutput(null);
      setShowHint(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialChallengeId]);

  function selectChallenge(ch: SqlChallenge) {
    setActiveId(ch.id);
    setSql(ch.starterSql);
    setOutput(null);
    setShowHint(false);
  }

  async function runQuery(overrideSql?: string) {
    const queryToRun = overrideSql ?? sql;
    setRunning(true);
    try {
      const res = await fetch("/api/sql-lab/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sql: queryToRun,
          challengeId: current?.id,
        }),
      });
      const data: SqlExecutionOutput & { persisted?: boolean } = await res.json();
      setOutput(data);

      if (data.ok && data.challengeVerification?.passed && current) {
        setSolvedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      }
    } catch {
      setOutput({
        ok: false,
        error: "Network error reaching /api/sql-lab/execute.",
        columns: [],
        rows: [],
        rowCount: 0,
        truncated: false,
        executionMs: 0,
        queryPlan: [],
        usesIndex: false,
        hasFullScan: false,
      });
    } finally {
      setRunning(false);
    }
  }

  const lineCount = Math.max(6, sql.split("\n").length);

  const QUERY_PLAN_PRESETS = [
    {
      label: "Index Scan Demo",
      tag: "INDEX",
      query:
        "SELECT name, cgpa\nFROM students\nWHERE branch = 'CSE' AND cgpa >= 8.5\nORDER BY cgpa DESC;",
    },
    {
      label: "Full Table Scan Demo",
      tag: "SCAN",
      query:
        "SELECT name, branch, cgpa\nFROM students\nWHERE LOWER(name) LIKE '%a%'\nORDER BY cgpa DESC;",
    },
    {
      label: "Window Rank Demo",
      tag: "CTE",
      query:
        "WITH ranked AS (\n  SELECT branch, name, cgpa,\n         DENSE_RANK() OVER (PARTITION BY branch ORDER BY cgpa DESC) AS rnk\n  FROM students\n)\nSELECT branch, name, cgpa, rnk\nFROM ranked\nWHERE rnk <= 2;",
    },
  ];

  return (
    <div className="flex flex-col gap-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#141916]/[0.12]">
        <div className="flex flex-col gap-2">
          <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            SQL &amp; B-Tree Query-Plan Studio
          </h1>
          <p className="text-[15px] text-[#4C544F] max-w-[62ch]">
            Write real <span className="font-mono text-[13px] text-[#141916]">SELECT</span>, <span className="font-mono text-[13px] text-[#141916]">JOIN</span>, <span className="font-mono text-[13px] text-[#141916]">HAVING</span>, and Window Function queries against a 4-table placement database and inspect live <span className="font-mono text-[13px] text-[#141916]">EXPLAIN QUERY PLAN</span> scans.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.12] flex items-center gap-3 shrink-0 w-fit">
          <Database className="w-4 h-4 text-[#113D2E]" />
          <div className="flex flex-col">
            <span className="font-mono text-[10px] text-[#4C544F]">CHALLENGES PASSED</span>
            <span className="font-mono text-[15px] font-semibold text-[#113D2E] tabular-nums">
              {solvedIds.length} / {challenges.length}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Workbench */}
      <div className="flex flex-col lg:flex-row gap-7 items-start">
        {/* Left Rail: Challenges & Schema Explorer */}
        <aside className="w-full lg:w-[356px] shrink-0 border border-[#141916]/[0.12] rounded-2xl overflow-hidden bg-[#FCFBFA]">
          <div className="p-2.5 border-b border-[#141916]/[0.1] bg-[#F5F3EE]">
            <div className="segmented-track grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setSidebarTab("challenges")}
                className={`py-2 text-[12.5px] cursor-pointer ${
                  sidebarTab === "challenges" ? "segmented-option-active" : "segmented-option"
                }`}
              >
                Challenges ({challenges.length})
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("schema")}
                className={`py-2 text-[12.5px] cursor-pointer ${
                  sidebarTab === "schema" ? "segmented-option-active" : "segmented-option"
                }`}
              >
                Schema &amp; Indexes (4)
              </button>
            </div>
          </div>

          {sidebarTab === "challenges" ? (
            <div className="max-h-[340px] lg:max-h-[700px] overflow-y-auto divide-y divide-[#141916]/[0.09]">
              {challenges.map((ch) => {
                const selected = ch.id === current?.id;
                const solved = solvedIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChallenge(ch)}
                    className={`w-full text-left px-4 py-3.5 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                      selected
                        ? "bg-[#ECE9E1]/60 border-l-[3px] border-l-[#113D2E]"
                        : "bg-white hover:bg-[#FCFBFA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#4C544F]">
                        #{String(ch.order).padStart(2, "0")} · {ch.difficulty}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {ch.requiresIndex ? (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FDF7EE] text-[#B46318] border border-[#E6D2B5] font-semibold">
                            INDEX REQ
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E4EEE9] text-[#113D2E] font-semibold">
                            {ch.conceptTag}
                          </span>
                        )}
                        {solved ? <CheckCircle2 className="w-3.5 h-3.5 text-[#113D2E] shrink-0" /> : null}
                      </div>
                    </div>
                    <div
                      className={`text-[13px] leading-snug ${
                        selected ? "font-semibold text-[#141916]" : "text-[#4C544F]"
                      }`}
                    >
                      {ch.title}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-h-[420px] lg:max-h-[700px] overflow-y-auto p-4 flex flex-col gap-4">
              {schemaDocs.map((tbl) => (
                <div key={tbl.name} className="p-3.5 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-[#141916]">
                      {tbl.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const previewSql = `SELECT * FROM ${tbl.name} LIMIT 10;`;
                        setSql(previewSql);
                        runQuery(previewSql);
                      }}
                      className="font-mono text-[11px] font-semibold text-[#113D2E] hover:underline cursor-pointer"
                    >
                      Preview ({tbl.rowCount} rows) →
                    </button>
                  </div>
                  <div className="flex flex-col gap-1">
                    {tbl.columns.map((col) => (
                      <div key={col.name} className="flex items-center justify-between text-[12px] font-mono">
                        <span className="text-[#141916]">{col.name}</span>
                        <span className="text-[#4C544F]">
                          {col.type} {col.note ? `· ${col.note}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                  {tbl.indexes.length > 0 ? (
                    <div className="pt-2 border-t border-[#141916]/[0.12] flex flex-col gap-0.5">
                      <span className="font-mono text-[10px] font-semibold text-[#113D2E]">B-TREE INDEXES</span>
                      {tbl.indexes.map((ix) => (
                        <span key={ix} className="font-mono text-[11px] text-[#4C544F] break-all">
                          {ix}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Right Workspace: Prompt + SQL Editor + EXPLAIN QUERY PLAN + Results */}
        <div className="flex-1 w-full flex flex-col gap-5">
          {current ? (
            <section className="p-6 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono px-2.5 py-1 rounded bg-[#113D2E] text-white text-[11px] font-semibold">
                    CHALLENGE #{String(current.order).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#4C544F]">
                    {current.difficulty} · {current.conceptTag}
                  </span>
                  {current.requiresIndex ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#FDF7EE] border border-[#E6D2B5] text-[#B46318]">
                      <Zap className="w-3 h-3" />
                      INDEX SCAN REQUIRED
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#113D2E] hover:underline cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>{showHint ? "Hide hint" : "Show hint"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSql(current.solutionSql);
                      setOutput(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4C544F] hover:text-[#141916] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load solution</span>
                  </button>
                </div>
              </div>

              <h2 className="text-[20px] font-semibold text-[#141916]">{current.title}</h2>
              <p className="text-[15px] leading-relaxed text-[#141916]">{current.prompt}</p>

              {showHint ? (
                <div className="p-3.5 rounded-lg bg-white border border-[#113D2E]/40 text-[13px] text-[#141916]">
                  <strong className="text-[#113D2E]">Hint:</strong> {current.hint}
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Quick Query-Plan Experiment Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#424D47]">
              1-CLICK QUERY-PLAN EXPERIMENTS:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {QUERY_PLAN_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setSql(preset.query);
                    runQuery(preset.query);
                  }}
                  className="chip-editorial inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium cursor-pointer"
                >
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      preset.tag === "SCAN"
                        ? "bg-[#FDF7EE] text-[#B46318]"
                        : "bg-[#E4EEE9] text-[#0E4A38]"
                    }`}
                  >
                    {preset.tag}
                  </span>
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Forest Charcoal SQL Editor with Synchronized Line-Number Gutter */}
          <section className="rounded-2xl overflow-hidden border border-[#222B27] bg-[#141917] shadow-lg flex flex-col">
            <div className="px-4 py-3 bg-[#1B221F] border-b border-[#2A3430] flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold text-[#E5F0EB]">
                <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3A4640]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3A4640]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0E4A38]" />
                </span>
                <Terminal className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>SQL STUDIO (READ-ONLY · CMD/CTRL + ENTER)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSql(current?.starterSql || "");
                    setOutput(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#242E29] hover:bg-[#2F3C36] border border-white/10 text-[#E5F0EB] font-mono text-[11px] font-medium cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => runQuery()}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-b from-[#17785A] to-[#105741] hover:from-[#1B8967] hover:to-[#126249] border border-[#6EE7B7]/25 text-white font-mono text-[11.5px] font-semibold cursor-pointer disabled:opacity-60 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_-4px_rgba(0,0,0,0.5)]"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>{running ? "Executing..." : "Run Query & Plan"}</span>
                </button>
              </div>
            </div>

            <div className="flex items-stretch bg-[#141917]">
              <div
                aria-hidden="true"
                className="select-none py-4 px-3 bg-[#111614] border-r border-[#222B27] font-mono text-[14px] leading-[1.68] text-[#5C6E65] text-right min-w-[44px]"
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <div className="grid flex-1 min-h-[168px] relative">
                <pre
                  aria-hidden="true"
                  style={{ fontFamily: "var(--font-mono)", fontVariantLigatures: "none" }}
                  className="col-start-1 row-start-1 m-0 p-4 text-[#E8F1EC] font-mono font-normal text-[14px] leading-[1.68] tracking-normal whitespace-pre-wrap break-words pointer-events-none select-none overflow-hidden"
                >
                  {highlightedNodes}
                </pre>
                <textarea
                  value={sql}
                  onChange={(e) => setSql(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !running) {
                      e.preventDefault();
                      runQuery();
                    } else if (e.key === "Tab") {
                      e.preventDefault();
                      const el = e.currentTarget;
                      const start = el.selectionStart;
                      const end = el.selectionEnd;
                      const next = sql.slice(0, start) + "  " + sql.slice(end);
                      setSql(next);
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 2;
                      });
                    }
                  }}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  aria-label="SQL query editor"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontVariantLigatures: "none",
                    WebkitTextFillColor: "transparent",
                  }}
                  className="col-start-1 row-start-1 w-full h-full min-h-[168px] m-0 p-4 border-0 bg-transparent text-transparent caret-[#6EE7B7] font-mono font-normal text-[14px] leading-[1.68] tracking-normal whitespace-pre-wrap break-words focus:outline-none resize-none selection:bg-[#1E6B52]/65 placeholder:text-[#5C6E65]"
                  placeholder="Write a SELECT or WITH ... SELECT query..."
                />
              </div>
            </div>
          </section>

          {/* Execution Output */}
          {output ? (
            !output.ok ? (
              <div
                role="alert"
                className="animate-enter p-4 rounded-xl bg-[#FEF2F2] border border-[#B91C1C] font-mono text-[13px] text-[#B91C1C]"
              >
                SQL Error: {output.error}
              </div>
            ) : (
              <div className="animate-enter flex flex-col gap-5">
                {/* Challenge Verification Banner */}
                {output.challengeVerification ? (
                  <div
                    className={`p-4 rounded-xl border-[1.5px] flex flex-wrap items-center justify-between gap-3 ${
                      output.challengeVerification.passed
                        ? "bg-[#E4EEE9] border-[#113D2E] text-[#113D2E]"
                        : "bg-[#F8F1E7] border-[#D97706] text-[#9E5316]"
                    }`}
                  >
                    <div className="text-[14px] font-semibold">
                      {output.challengeVerification.passed ? "✓ " : "• "}
                      {output.challengeVerification.message}
                    </div>
                    <div className="flex items-center gap-2.5 font-mono text-[12px] font-semibold">
                      {output.challengeVerification.passed && output.persisted ? (
                        <span className="px-2 py-0.5 rounded bg-white/80 text-[#113D2E] border border-[#113D2E]/25 text-[11px]">
                          Saved to profile
                        </span>
                      ) : null}
                      <span>
                        {output.executionMs} ms · {output.rowCount} row(s)
                      </span>
                    </div>
                  </div>
                ) : null}

                {/* Live EXPLAIN QUERY PLAN Analyzer */}
                <section className="p-5 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#141916]">
                      SQLITE EXPLAIN QUERY PLAN (LIVE ENGINE ANALYSIS)
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold">
                      {output.usesIndex ? (
                        <span className="px-2.5 py-1 rounded bg-[#E4EEE9] text-[#113D2E] border border-[#113D2E]/30">
                          INDEX / PK SEARCH USED
                        </span>
                      ) : null}
                      {output.hasFullScan ? (
                        <span className="px-2.5 py-1 rounded bg-[#F8F1E7] text-[#9E5316] border border-[#D97706]/40">
                          FULL TABLE SCAN DETECTED
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white border border-[#141916]/[0.12] font-mono text-[12px] leading-[1.7] text-[#141916] flex flex-col gap-1">
                    {output.queryPlan.map((step, i) => (
                      <div key={i}>
                        <span className="text-[#113D2E] font-semibold mr-2">[{step.id}]</span>
                        <span>{step.detail}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Live Result Table */}
                <section className="border border-[#141916]/[0.12] rounded-xl overflow-hidden bg-white">
                  <div className="px-4 py-3 bg-[#ECE9E1]/60 border-b border-[#141916]/[0.12] flex items-center justify-between font-mono text-[12px] text-[#4C544F]">
                    <span className="font-semibold text-[#141916]">
                      QUERY RESULT ({output.rowCount} ROW{output.rowCount === 1 ? "" : "S"})
                    </span>
                    <span>{output.executionMs} ms</span>
                  </div>
                  {output.rows.length === 0 ? (
                    <div className="p-6 text-[14px] text-[#4C544F]">
                      Query executed cleanly and returned 0 rows.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[460px]">
                        <thead>
                          <tr className="border-b border-[#141916]/[0.12] bg-[#FCFBFA] font-mono text-[12px] font-semibold text-[#4C544F]">
                            {output.columns.map((col) => (
                              <th key={col} className="py-2.5 px-4">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="font-mono text-[13px]">
                          {output.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="border-b border-[#141916]/[0.09] last:border-b-0">
                              {output.columns.map((col) => (
                                <td key={col} className="py-2.5 px-4 text-[#141916]">
                                  {row[col] === null || row[col] === undefined ? (
                                    <span className="text-[#8A9991] italic">NULL</span>
                                  ) : (
                                    String(row[col])
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
