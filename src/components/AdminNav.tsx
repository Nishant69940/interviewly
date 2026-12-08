"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "./BrandMark";

const ADMIN_ITEMS = [
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/study", label: "Study" },
];

export function AdminNav({ userName, role }: { userName: string; role: string }) {
  const pathname = usePathname();
  const visibleItems =
    role === "RATER"
      ? [
          { href: "/admin/study/rate", label: "Blind Rating" },
          { href: "/admin/study", label: "Study Results" },
        ]
      : ADMIN_ITEMS;

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <header className="no-print sticky top-0 z-20 bg-[#F5F3EE]/88 backdrop-blur-md border-b border-[#141916]/[0.09]">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-14 h-[70px] flex items-center justify-between gap-3 lg:gap-5">
        <div className="shrink-0">
          <BrandMark
            href={role === "RATER" ? "/admin/study/rate" : "/admin/questions"}
            badge={role === "RATER" ? "RATER" : "ADMIN"}
          />
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex items-center gap-0.5 p-1 rounded-full bg-[#EAE6DD]/85 border border-[#141916]/[0.07] shadow-[inset_0_1px_2px_rgba(20,25,22,0.045)]"
        >
          {visibleItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin/study" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 lg:px-4 py-1.5 rounded-full text-[13px] lg:text-[13.5px] whitespace-nowrap transition-all ${
                  active
                    ? "bg-[#FCFBFA] text-[#113D2E] font-semibold shadow-[inset_0_1px_0_#FFFFFF,0_1px_3px_rgba(20,25,22,0.09)]"
                    : "font-medium text-[#4C544F] hover:text-[#141916] hover:bg-[#FCFBFA]/50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {role === "ADMIN" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ECE9E1] hover:bg-[#E4DFD4] border border-[#141916]/[0.1] text-[12.5px] font-medium text-[#141916] whitespace-nowrap transition-all"
            >
              <span>Student view</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#4C544F]" />
            </Link>
          ) : null}

          <div className="hidden lg:inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full bg-[#FCFBFA] border border-[#141916]/[0.12] shadow-[inset_0_1px_0_#FFFFFF,0_1px_2px_rgba(20,25,22,0.04)]">
            <span className="w-7 h-7 rounded-full bg-[#113D2E] text-[#F5F3EE] font-mono text-[10.5px] font-medium flex items-center justify-center shrink-0">
              {initials || "AD"}
            </span>
            <span className="text-[13px] font-medium text-[#141916] whitespace-nowrap">
              {userName}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
