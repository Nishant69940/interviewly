"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Interviewly Error Boundary]", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F5F3EE] flex flex-col justify-between px-5 md:px-14 py-8">
      <header className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
        <BrandMark href="/" />
        <Link
          href="/dashboard"
          className="btn-editorial-secondary px-4 py-2 rounded-full text-[13px] font-medium"
        >
          Go to Studio
        </Link>
      </header>

      <main className="max-w-[680px] w-full mx-auto my-auto py-14">
        <div className="p-9 md:p-12 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] shadow-[0_12px_36px_-18px_rgba(20,25,22,0.12)] flex flex-col items-start gap-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8F1E7] border border-[#D48A3B]/45 font-mono text-[11px] font-semibold tracking-[0.07em] text-[#9E5316]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C27A34]" />
            <span>RUNTIME RECOVERY · UNEXPECTED INTERRUPT</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
              Something went off-script.
            </h1>
            <p className="text-[15px] leading-[1.68] text-[#4C544F] max-w-[52ch]">
              A temporary rendering or data error interrupted this view. Your saved mock answers,
              rubric scores, and SQL challenge solves remain safely persisted in the database.
            </p>
            {error?.digest ? (
              <div className="mt-1 font-mono text-[11.5px] text-[#4C544F] px-3 py-1.5 rounded-lg bg-[#ECE9E1]/65 border border-[#141916]/[0.09] w-fit">
                Reference: {error.digest}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="btn-editorial-primary inline-flex items-center gap-2 px-6 py-3 rounded-full text-[14px] font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try again</span>
            </button>
            <Link
              href="/dashboard"
              className="btn-editorial-secondary px-5 py-3 rounded-full text-[14px] font-medium"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </main>

      <footer className="max-w-[1440px] w-full mx-auto pt-4 border-t border-[#141916]/[0.09] flex items-center justify-between font-mono text-[11px] text-[#4C544F]">
        <span>INTERVIEWLY · TECHNICAL PLACEMENT STUDIO</span>
        <span>Practice feedback, not a hiring prediction.</span>
      </footer>
    </div>
  );
}
