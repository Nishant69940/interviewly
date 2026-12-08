"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { CommandPalette } from "./CommandPalette";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/prepare", label: "Prepare" },
  { href: "/practice", label: "Practice" },
  { href: "/sql-lab", label: "SQL Lab" },
  { href: "/mock", label: "Mocks" },
  { href: "/progress", label: "Progress" },
];

export function CandidateNav({
  userName,
  userRole,
}: {
  userName: string;
  userRole?: string;
}) {
  const pathname = usePathname();
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <>
      <header className="no-print sticky top-0 z-20 bg-[#F5F3EE]/88 backdrop-blur-md border-b border-[#141916]/[0.09]">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-14 h-[70px] flex items-center justify-between gap-3 lg:gap-5">
          <div className="shrink-0">
            <BrandMark href="/dashboard" />
          </div>

          {/* Recessed Editorial Pill Navigation Bar */}
          <nav
            aria-label="Candidate navigation"
            className="hidden md:flex items-center gap-0.5 p-1 rounded-full bg-[#EAE6DD]/85 border border-[#141916]/[0.07] shadow-[inset_0_1px_2px_rgba(20,25,22,0.045)] min-w-0"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 lg:px-4 py-1.5 rounded-full text-[13px] lg:text-[13.5px] whitespace-nowrap transition-all ${
                    active
                      ? "bg-[#FCFBFA] text-[#113D2E] font-semibold shadow-[inset_0_1px_0_#FFFFFF,0_1px_3px_rgba(20,25,22,0.09),0_3px_8px_-3px_rgba(17,61,46,0.12)]"
                      : "font-medium text-[#4C544F] hover:text-[#141916] hover:bg-[#FCFBFA]/50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Unified Right Utility Cluster (All Sculpted Pills) */}
          <div className="flex items-center gap-2 shrink-0">
            {userRole === "ADMIN" || userRole === "RATER" ? (
              <Link
                href={userRole === "RATER" ? "/admin/study/rate" : "/admin/questions"}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ECE9E1] hover:bg-[#E4DFD4] border border-[#141916]/[0.1] text-[12.5px] font-medium text-[#141916] whitespace-nowrap transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#C27A34] shrink-0" />
                <span>{userRole === "RATER" ? "Blind Rating" : "Admin"}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#4C544F]" />
              </Link>
            ) : null}

            <CommandPalette />

            <Link
              href="/profile"
              className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border shrink-0 transition-all ${
                pathname === "/profile"
                  ? "bg-[#EBF2EE] border-[#113D2E]/50 shadow-[0_0_0_1px_rgba(17,61,46,0.2),0_2px_8px_-3px_rgba(17,61,46,0.18)]"
                  : "bg-[#FCFBFA] border-[#141916]/[0.12] shadow-[inset_0_1px_0_#FFFFFF,0_1px_2px_rgba(20,25,22,0.04)] hover:border-[#141916]/28 hover:-translate-y-[0.5px]"
              }`}
            >
              <span className="w-7 h-7 rounded-full bg-[#113D2E] text-[#F5F3EE] font-mono text-[10.5px] font-medium tracking-tight flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                {initials || "AS"}
              </span>
              <span className="hidden sm:inline text-[13px] font-medium text-[#141916] truncate max-w-[100px] lg:max-w-[140px] xl:max-w-[175px]">
                {userName}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-20 bg-[#FCFBFA]/95 backdrop-blur-md border-t border-[#141916]/[0.1] px-2 py-2 flex items-center justify-around gap-0.5"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const shortLabel =
            item.label === "Dashboard"
              ? "Home"
              : item.label === "SQL Lab"
              ? "SQL"
              : item.label;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`text-[11px] px-2.5 py-1.5 rounded-full whitespace-nowrap ${
                active
                  ? "font-semibold text-[#113D2E] bg-[#E4EEE9]"
                  : "font-medium text-[#4C544F]"
              }`}
            >
              {shortLabel}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
