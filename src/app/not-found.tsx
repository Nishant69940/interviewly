import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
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
          <div className="flex items-center gap-3">
            <svg width="36" height="36" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <circle cx="22" cy="22" r="18" stroke="#141916" strokeOpacity="0.16" strokeWidth="1" />
              <circle cx="22" cy="22" r="10" stroke="#113D2E" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="22" y1="3" x2="22" y2="41" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
              <line x1="3" y1="22" x2="41" y2="22" stroke="#141916" strokeOpacity="0.12" strokeWidth="1" />
              <circle cx="22" cy="22" r="2.5" fill="#C27A34" />
            </svg>
            <div className="font-mono text-[11px] font-semibold tracking-[0.09em] text-[#113D2E]">
              FOLIO 404 · ROUTE NOT FOUND
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <h1 className="font-editorial text-[38px] md:text-[46px] leading-[1.05] tracking-[-0.025em] text-[#141916]">
              This page isn&apos;t in the syllabus.
            </h1>
            <p className="text-[15px] leading-[1.68] text-[#4C544F] max-w-[50ch]">
              The subject, mock report, or route you opened doesn&apos;t exist or may have been moved.
              Jump back into your studio or browse the six core CS subjects directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/dashboard"
              className="btn-editorial-primary px-6 py-3 rounded-full text-[14px] font-medium"
            >
              Return to Studio →
            </Link>
            <Link
              href="/prepare"
              className="btn-editorial-secondary px-5 py-3 rounded-full text-[14px] font-medium"
            >
              Open Prepare Index
            </Link>
            <Link
              href="/sql-lab"
              className="btn-editorial-secondary px-5 py-3 rounded-full text-[14px] font-medium"
            >
              SQL Studio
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
