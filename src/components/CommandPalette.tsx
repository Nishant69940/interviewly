"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  BookOpen,
  Database,
  FileText,
  Sparkles,
  CornerDownLeft,
  X,
} from "lucide-react";
import { COMMAND_PALETTE_ITEMS, type CommandCategory, type CommandItem } from "@/lib/command-index";

const CATEGORY_META: Record<CommandCategory, { label: string; icon: typeof Search }> = {
  ACTION: { label: "Quick Actions", icon: Sparkles },
  TOPIC: { label: "Study Topics (42)", icon: BookOpen },
  SQL: { label: "SQL Lab Challenges (12)", icon: Database },
  CHEATSHEET: { label: "Cheat Sheets (7)", icon: FileText },
};

function matchesQuery(item: CommandItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const title = item.title.toLowerCase();
  const sub = item.subtitle.toLowerCase();
  const kw = item.keywords.toLowerCase();

  if (title.includes(q)) return 4;
  if (sub.includes(q)) return 3;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.every((t) => title.includes(t) || sub.includes(t) || kw.includes(t))) {
    return 2;
  }
  return 0;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 15);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) {
      // Curated default preview: 6 actions + 4 popular topics + 2 optimization SQL challenges
      return [
        ...COMMAND_PALETTE_ITEMS.filter((i) => i.category === "ACTION"),
        ...COMMAND_PALETTE_ITEMS.filter((i) => i.id === "sql-fix-non-sargable-scan" || i.id === "sql-branch-top2-window"),
        ...COMMAND_PALETTE_ITEMS.filter((i) =>
          ["topic-dbms-2", "topic-os-3", "topic-cn-1", "topic-frontend-1"].includes(i.id)
        ),
      ];
    }

    return COMMAND_PALETTE_ITEMS.map((item) => ({ item, rank: matchesQuery(item, q) }))
      .filter((x) => x.rank > 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 16)
      .map((x) => x.item);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function navigateTo(item: CommandItem) {
    setOpen(false);
    setQuery("");
    router.push(item.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      navigateTo(filtered[activeIndex]);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette (Cmd+K)"
        className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full border border-[#141916]/[0.12] bg-[#FCFBFA] hover:border-[#141916]/28 hover:-translate-y-[0.5px] text-[#4C544F] hover:text-[#141916] shadow-[inset_0_1px_0_#FFFFFF,0_1px_2px_rgba(20,25,22,0.04)] transition-all cursor-pointer shrink-0"
      >
        <Search className="w-3.5 h-3.5 text-[#113D2E] shrink-0" />
        <span className="hidden xl:inline text-[12.5px] font-medium text-[#4C544F]">Search…</span>
        <kbd className="hidden sm:inline-flex items-center font-mono text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#ECE9E1] border border-[#141916]/[0.08] text-[#4C544F]">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Palette"
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#151B18]/45 backdrop-blur-xs animate-enter"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[640px] rounded-2xl bg-white border border-[#141916]/[0.12] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#141916]/[0.12] bg-[#F5F3EE]">
              <Search className="w-4 h-4 text-[#0E4A38] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Jump to any of 42 CS & LLD topics, 12 SQL challenges, cheat sheets, or actions…"
                className="flex-1 bg-transparent text-[15px] text-[#151B18] placeholder:text-[#6B7A72] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="p-1 rounded hover:bg-[#E4EEE9] text-[#424D47] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-[#141916]/[0.12] text-[#424D47] hover:text-[#151B18] cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[420px] overflow-y-auto py-2 divide-y divide-[#F0F3EE]">
              {filtered.length === 0 ? (
                <div className="px-5 py-10 text-center flex flex-col gap-1.5">
                  <span className="text-[14px] font-semibold text-[#151B18]">
                    No matching topics, SQL challenges, or actions
                  </span>
                  <span className="text-[13px] text-[#424D47]">
                    Try &ldquo;B+ Tree&rdquo;, &ldquo;SARGable&rdquo;, &ldquo;Deadlock&rdquo;, &ldquo;Event Loop&rdquo;, or &ldquo;Mixed Mock&rdquo;.
                  </span>
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const meta = CATEGORY_META[item.category];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeItemRef : null}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigateTo(item)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isActive ? "bg-[#E4EEE9]/75" : "bg-white hover:bg-[#F5F3EE]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? "bg-[#0E4A38] text-white"
                              : "bg-[#F2F4F0] text-[#0E4A38]"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[14px] font-semibold text-[#151B18] truncate">
                            {item.title}
                          </span>
                          <span className="text-[12px] text-[#424D47] truncate">
                            {item.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge ? (
                          <span
                            className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded ${
                              item.badge === "INDEX REQ"
                                ? "bg-[#FDF7EE] text-[#B46318] border border-[#E6D2B5]"
                                : "bg-[#F2F4F0] text-[#424D47]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                        {isActive ? (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#0E4A38]" />
                        ) : null}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Key Hints */}
            <div className="px-4 py-2.5 bg-[#F5F3EE] border-t border-[#141916]/[0.12] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#424D47]">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>ESC Close</span>
              </div>
              <span>{COMMAND_PALETTE_ITEMS.length} indexed items · instant jump</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
