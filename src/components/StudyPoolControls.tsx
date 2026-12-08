"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StudyPoolControls({
  demoCount,
  realCount,
}: {
  demoCount: number;
  realCount: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function runAction(action: "clear_demo" | "sample_real") {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/study-pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, limit: 30 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }
      setMessage(data.message || "Study pool updated.");
      router.refresh();
    } catch {
      setError("Network error updating study pool.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            STUDY POOL MANAGER (ADMIN ONLY)
          </div>
          <p className="text-[14px] text-[#4C544F]">
            Current pool: <span className="font-mono font-semibold text-[#141916]">{realCount}</span> real student answer(s) · <span className="font-mono font-semibold text-[#141916]">{demoCount}</span> seeded demo answer(s).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy || demoCount === 0}
            onClick={() => runAction("clear_demo")}
            className="btn-editorial-danger px-4 py-2.5 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-40"
          >
            Clear demo study data
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction("sample_real")}
            className="btn-editorial-primary px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-50"
          >
            Sample up to 30 real answers
          </button>
        </div>
      </div>

      {message ? (
        <div className="p-3.5 rounded-md bg-[#E4EEE9] border border-[#113D2E] text-[13px] text-[#113D2E] font-medium">
          {message}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#B91C1C] text-[13px] text-[#B91C1C]">
          {error}
        </div>
      ) : null}
    </section>
  );
}
