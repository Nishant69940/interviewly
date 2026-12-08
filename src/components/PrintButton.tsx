"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print / Export PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print btn-editorial-secondary inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer"
    >
      <Printer className="w-3.5 h-3.5 text-[#113D2E]" />
      <span>{label}</span>
    </button>
  );
}
