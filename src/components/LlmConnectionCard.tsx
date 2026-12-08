"use client";

import { useState } from "react";

export function LlmConnectionCard({
  mode,
  model,
  baseUrl,
  hasKey,
}: {
  mode: string;
  model: string;
  baseUrl: string;
  hasKey: boolean;
}) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  async function handleTest() {
    setTesting(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/llm-test", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setResult({
          ok: false,
          message: data.error || "Connection check failed.",
        });
        return;
      }
      setResult({
        ok: true,
        message: `Connected (${data.mode.toUpperCase()} · ${data.model}) — rubric probe scored ${data.sampleScore}/100 in ${data.latencyMs} ms (${data.tokensUsed} tokens, quote verified: ${data.evidenceVerified ? "yes" : "no"}).`,
      });
    } catch {
      setResult({ ok: false, message: "Network error calling /api/admin/llm-test." });
    } finally {
      setTesting(false);
    }
  }

  const isLive = mode === "live" && hasKey;

  return (
    <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
              AI EVALUATOR PROVIDER STATUS
            </span>
            <span
              className={`font-mono px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                isLive
                  ? "bg-[#E4EEE9] text-[#113D2E]"
                  : "bg-[#F8F1E7] text-[#9E5316] border border-[#F59E0B]"
              }`}
            >
              {isLive ? "LIVE API ACTIVE" : "DETERMINISTIC MOCK MODE"}
            </span>
          </div>
          <p className="text-[14px] text-[#4C544F]">
            Model: <span className="font-mono font-semibold text-[#141916]">{model}</span> · Endpoint:{" "}
            <span className="font-mono text-[13px] text-[#141916]">{baseUrl}</span> · Key:{" "}
            <span className="font-mono font-semibold text-[#141916]">
              {hasKey ? "Configured" : "Not set (.env)"}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-50"
        >
          {testing ? "Testing evaluator..." : "Run live evaluator self-test"}
        </button>
      </div>

      {result ? (
        <div
          role={result.ok ? "status" : "alert"}
          className={`p-3.5 rounded-md border text-[13px] font-medium ${
            result.ok
              ? "bg-[#E4EEE9] border-[#113D2E] text-[#113D2E]"
              : "bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C]"
          }`}
        >
          {result.message}
        </div>
      ) : null}
    </section>
  );
}
