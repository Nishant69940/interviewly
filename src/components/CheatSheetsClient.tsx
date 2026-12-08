"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Printer, Search } from "lucide-react";
import type { SubjectCheatSheet } from "@/lib/cheatsheets";

export function CheatSheetsClient({
  sheets,
  initialSubject,
}: {
  sheets: SubjectCheatSheet[];
  initialSubject: string;
}) {
  const [selected, setSelected] = useState(initialSubject || "all");
  const [query, setQuery] = useState("");

  const visibleSheets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheets
      .filter((s) => selected === "all" || s.slug === selected)
      .map((s) => {
        if (!q) return s;
        const matchingSections = s.sections.filter(
          (sec) =>
            sec.title.toLowerCase().includes(q) ||
            sec.headers.some((h) => h.toLowerCase().includes(q)) ||
            sec.rows.some((r) => r.some((c) => c.toLowerCase().includes(q)))
        );
        const matchingTraps = s.rapidFireTraps.filter((t) => t.toLowerCase().includes(q));
        if (
          matchingSections.length === 0 &&
          matchingTraps.length === 0 &&
          !s.name.toLowerCase().includes(q)
        ) {
          return null;
        }
        return {
          ...s,
          sections: matchingSections.length > 0 ? matchingSections : s.sections,
          rapidFireTraps: matchingTraps.length > 0 ? matchingTraps : s.rapidFireTraps,
        };
      })
      .filter((x): x is SubjectCheatSheet => Boolean(x));
  }, [sheets, selected, query]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link
            href="/prepare"
            className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E] hover:underline"
          >
            ← PREPARE / LAST-MINUTE CHEAT SHEETS
          </Link>
          <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            Placement Quick-Reference Sheets
          </h1>
          <p className="text-[15px] text-[#4C544F]">
            High-yield tables, Big-O complexities, status codes, and rapid-fire traps for night-before revision.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print btn-editorial-secondary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer w-fit"
        >
          <Printer className="w-4 h-4 text-[#113D2E]" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelected("all")}
            className={`px-4 py-2 text-[13px] font-medium cursor-pointer ${
              selected === "all" ? "chip-editorial-active" : "chip-editorial"
            }`}
          >
            All 6 Subjects
          </button>
          {sheets.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => setSelected(s.slug)}
              className={`px-4 py-2 text-[13px] font-medium cursor-pointer ${
                selected === s.slug ? "chip-editorial-active" : "chip-editorial"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2.5 w-full lg:w-[320px] px-3.5 py-2.5 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] focus-within:border-[#113D2E]">
          <Search className="w-4 h-4 text-[#4C544F] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter e.g. Phantom, 403, Heap, SOLID..."
            className="w-full bg-transparent text-[14px] text-[#141916] placeholder:text-[#4C544F] focus:outline-none"
          />
        </label>
      </div>

      {visibleSheets.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] text-center text-[14px] text-[#4C544F]">
          No cheat sheet entries matched &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {visibleSheets.map((sheet) => (
            <section
              key={sheet.slug}
              className="p-6 md:p-8 rounded-2xl bg-white border border-[#141916]/[0.12] flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#141916]/[0.12]">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
                    CHEAT SHEET · {sheet.name.toUpperCase()}
                  </span>
                  <h2 className="text-[24px] font-semibold text-[#141916]">{sheet.tagline}</h2>
                </div>
                <div className="no-print flex items-center gap-2.5">
                  <Link
                    href={`/prepare/${sheet.slug}`}
                    className="px-3.5 py-2 rounded-md border border-[#141916]/[0.12] hover:border-[#111614] text-[13px] font-medium text-[#141916]"
                  >
                    Full Notes
                  </Link>
                  <Link
                    href={`/practice?subject=${sheet.slug}`}
                    className="px-3.5 py-2 rounded-md bg-[#113D2E] hover:bg-[#0B2B20] text-white text-[13px] font-semibold"
                  >
                    Practice {sheet.name} →
                  </Link>
                </div>
              </div>

              <div className="flex flex-col gap-6">
                {sheet.sections.map((sec) => (
                  <div key={sec.title} className="border border-[#141916]/[0.12] rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-[#ECE9E1]/60 border-b border-[#141916]/[0.12] font-mono text-[12px] font-semibold text-[#141916]">
                      {sec.title.toUpperCase()}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[540px]">
                        <thead>
                          <tr className="border-b border-[#141916]/[0.12] bg-[#FCFBFA] font-mono text-[11px] font-semibold text-[#4C544F]">
                            {sec.headers.map((h) => (
                              <th key={h} className="py-2.5 px-4 uppercase">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="text-[14px]">
                          {sec.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="border-b border-[#141916]/[0.09] last:border-b-0">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-3 px-4 ${
                                    cIdx === 0
                                      ? "font-semibold text-[#141916] whitespace-nowrap"
                                      : "text-[#4C544F]"
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-5 rounded-xl bg-[#F8F1E7] border border-[#D97706] flex flex-col gap-2.5">
                <div className="font-mono text-[12px] font-semibold text-[#9E5316]">
                  5-SECOND RAPID-FIRE INTERVIEW TRAPS
                </div>
                <ul className="flex flex-col gap-1.5">
                  {sheet.rapidFireTraps.map((trap, i) => (
                    <li key={i} className="text-[14px] leading-relaxed text-[#141916]">
                      • {trap}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
