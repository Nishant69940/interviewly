"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ArrowUpRight, ArrowRight } from "lucide-react";

interface TopicSummary {
  id: string;
  orderIndex: number;
  title: string;
  completed: boolean;
}

interface SubjectCardData {
  id: string;
  slug: string;
  name: string;
  description: string;
  orderIndex: number;
  topics: TopicSummary[];
}

export function PrepareBrowser({ subjects }: { subjects: SubjectCardData[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.topics.some((t) => t.title.toLowerCase().includes(q))
    );
  }, [subjects, query]);

  return (
    <div className="flex flex-col gap-10 animate-enter">
      {/* Header + Quiet Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="font-editorial text-[38px] md:text-[46px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            Study curriculum
          </h1>
          <p className="text-[15px] text-[#4C544F] max-w-[52ch]">
            36 deep engineering study guides across six placement subjects, with code traces, matrices, and interview follow-ups.
          </p>
        </div>

        <label className="flex items-center gap-2.5 w-full md:w-[360px] px-3.5 py-2.5 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] focus-within:border-[#113D2E]">
          <Search className="w-4 h-4 text-[#4C544F] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter topics (B+ Tree, Deadlock, TCP…)"
            className="w-full bg-transparent text-[14px] text-[#141916] placeholder:text-[#6B756F] focus:outline-none"
          />
        </label>
      </div>

      {/* Editorial Index Ledger */}
      {filtered.length === 0 ? (
        <div className="py-16 border-t border-b border-[#141916]/[0.14] text-center flex flex-col items-center gap-3.5">
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="opacity-80">
            <circle cx="22" cy="22" r="18" stroke="#141916" strokeOpacity="0.16" strokeWidth="1" />
            <circle cx="22" cy="22" r="10" stroke="#113D2E" strokeOpacity="0.45" strokeWidth="1" />
            <line x1="22" y1="2" x2="22" y2="42" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
            <line x1="2" y1="22" x2="42" y2="22" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="22" cy="22" r="2.5" fill="#C27A34" />
          </svg>
          <div className="font-editorial text-[24px] text-[#141916]">No matching topics</div>
          <p className="text-[14px] text-[#4C544F]">
            Try searching for B+ Tree, Deadlock, TCP, SOLID, Heaps, or Event Loop.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="btn-editorial-secondary px-5 py-2 rounded-full text-[13px] font-medium cursor-pointer"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="border-t border-b border-[#141916]/[0.16] divide-y divide-[#141916]/[0.12]">
          {filtered.map((s) => {
            const done = s.topics.filter((t) => t.completed).length;
            const total = s.topics.length || 1;
            const pct = Math.round((done / total) * 100);

            return (
              <Link
                key={s.id}
                href={`/prepare/${s.slug}`}
                className="group py-7 px-3 -mx-3 rounded-lg hover:bg-[#ECE9E1]/65 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center transition-colors"
              >
                <div className="lg:col-span-4 flex items-baseline gap-4">
                  <span className="font-mono text-[12px] text-[#4C544F] tabular-nums shrink-0">
                    0{s.orderIndex}
                  </span>
                  <h2 className="font-editorial text-[26px] leading-snug text-[#141916] group-hover:text-[#113D2E] transition-colors">
                    {s.name}
                  </h2>
                </div>

                <p className="lg:col-span-5 text-[14px] leading-[1.65] text-[#4C544F]">
                  {s.description}
                </p>

                <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-5">
                  <div className="flex flex-col gap-1.5 w-[130px]">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#4C544F] tabular-nums">
                      <span>{done} / {s.topics.length} read</span>
                      <span className="text-[#113D2E] font-medium">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#E2DFD7] overflow-hidden">
                      <div className="h-full bg-[#113D2E]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#113D2E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Quiet Printable Cheat Sheets Band */}
      <div className="p-8 md:p-10 rounded-2xl editorial-evergreen-card text-[#F5F3EE] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          fill="none"
          className="pointer-events-none select-none absolute -top-10 -right-8 w-[210px] h-[210px] opacity-[0.13]"
        >
          <circle cx="150" cy="70" r="46" stroke="#D5E6DF" strokeWidth="1" />
          <circle cx="150" cy="70" r="76" stroke="#D5E6DF" strokeWidth="1" />
          <circle cx="150" cy="70" r="106" stroke="#D5E6DF" strokeWidth="1" />
          <circle cx="150" cy="70" r="4" fill="#D48A3B" />
        </svg>
        <div className="relative z-10 flex flex-col gap-2 max-w-[600px]">
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] tracking-[0.08em] text-[#B6D3C7]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D48A3B]" />
            <span>NIGHT-BEFORE REVISION · PRINTABLE PDF</span>
          </div>
          <h2 className="font-editorial text-[30px] leading-tight">
            Last-minute placement cheat sheets
          </h2>
          <p className="text-[14.5px] text-[#CFE2DA] leading-relaxed">
            ACID isolation matrix, Big-O tables, HTTP status codes, Coffman conditions, SOLID map, LLD concurrency patterns, and rapid-fire traps across all seven tracks.
          </p>
        </div>
        <Link
          href="/prepare/cheatsheets"
          className="relative z-10 btn-editorial-light group inline-flex items-center gap-2.5 pl-6 pr-5 py-3 rounded-full text-[14px] font-medium shrink-0 w-fit"
        >
          <span>Open cheat sheets</span>
          <span className="w-5 h-5 rounded-full bg-[#113D2E]/10 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
