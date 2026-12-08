"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface BlindItem {
  turnId: string;
  studyOrder: number;
  topicTitle: string;
  questionText: string;
  answerText: string;
  keyPoints: string[];
  myRating: {
    correctness: number;
    depth: number;
    relevance: number;
    clarity: number;
    locked: boolean;
  } | null;
}

export function BlindRatingClient({ items }: { items: BlindItem[] }) {
  const router = useRouter();
  const firstUnratedIdx = Math.max(
    0,
    items.findIndex((x) => !x.myRating?.locked)
  );
  const [idx, setIdx] = useState(firstUnratedIdx);
  const current = items[idx] || items[0];

  const [correctness, setCorrectness] = useState(current?.myRating?.correctness ?? 4);
  const [depth, setDepth] = useState(current?.myRating?.depth ?? 3);
  const [relevance, setRelevance] = useState(current?.myRating?.relevance ?? 4);
  const [clarity, setClarity] = useState(current?.myRating?.clarity ?? 4);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  function goTo(newIdx: number) {
    const next = items[newIdx];
    if (!next) return;
    setIdx(newIdx);
    setCorrectness(next.myRating?.correctness ?? 4);
    setDepth(next.myRating?.depth ?? 3);
    setRelevance(next.myRating?.relevance ?? 4);
    setClarity(next.myRating?.clarity ?? 4);
    setNotice("");
  }

  async function handleLock() {
    if (!current) return;
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/blind-rating", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnId: current.turnId,
          correctness,
          depth,
          relevance,
          clarity,
        }),
      });
      if (res.ok) {
        setNotice(`Answer ${current.studyOrder} locked.`);
        router.refresh();
        if (idx + 1 < items.length) {
          goTo(idx + 1);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  const lockedCount = items.filter((i) => i.myRating?.locked).length;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/admin/study" className="font-mono text-[12px] font-semibold text-[#113D2E] hover:underline">
            ← STUDY RESULTS / BLIND RATING
          </Link>
          <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-[#141916]">
            Answer {current?.studyOrder ?? 1} of {items.length}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-md bg-[#ECE9E1]/65 border border-[#141916]/[0.12] text-[13px] font-medium text-[#141916]">
            Blind mode active · AI scores &amp; other rater&apos;s scores hidden
          </div>
          <div className="font-mono px-3.5 py-2 rounded-md bg-[#E4EEE9] text-[12px] font-semibold text-[#113D2E]">
            Your progress: {lockedCount} / {items.length}
          </div>
        </div>
      </div>

      {current ? (
        <div className="flex flex-col lg:flex-row gap-9 items-start">
          <div className="flex-1 w-full flex flex-col gap-5">
            <section className="p-6 rounded-xl bg-[#ECE9E1]/65 border border-[#141916]/[0.12] flex flex-col gap-2">
              <div className="font-mono text-[12px] font-semibold text-[#4C544F]">
                QUESTION · {current.topicTitle.toUpperCase()}
              </div>
              <h2 className="text-[19px] font-semibold leading-relaxed text-[#141916]">
                {current.questionText}
              </h2>
            </section>

            <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-2.5">
              <div className="flex items-center justify-between font-mono text-[12px]">
                <span className="font-semibold text-[#113D2E]">ANONYMOUS CANDIDATE ANSWER</span>
                <span className="text-[#4C544F]">
                  ID #{100 + current.studyOrder} · Identity hidden
                </span>
              </div>
              <p className="text-[15px] leading-[1.75] text-[#141916]">{current.answerText}</p>
            </section>

            <section className="p-5 rounded-xl bg-[#ECE9E1]/65 border border-[#141916]/[0.12] flex flex-col gap-2">
              <div className="font-mono text-[12px] font-semibold text-[#4C544F]">REFERENCE KEY POINTS</div>
              {current.keyPoints.map((kp, i) => (
                <div key={i} className="text-[14px] leading-relaxed text-[#141916]">
                  • {kp}
                </div>
              ))}
            </section>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => goTo(idx - 1)}
                className="px-4 py-2 rounded-md border border-[#141916]/[0.12] hover:border-[#111614] text-[13px] font-medium text-[#141916] disabled:opacity-40 cursor-pointer"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={idx >= items.length - 1}
                onClick={() => goTo(idx + 1)}
                className="px-4 py-2 rounded-md border border-[#141916]/[0.12] hover:border-[#111614] text-[13px] font-medium text-[#141916] disabled:opacity-40 cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>

          <aside className="w-full lg:w-[440px] shrink-0 p-7 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-5">
            <div className="font-mono text-[13px] font-semibold text-[#141916]">YOUR BLIND RATINGS (0 – 5)</div>
            {notice ? (
              <div className="p-3 rounded bg-[#E4EEE9] text-[13px] text-[#113D2E] font-medium">
                {notice}
              </div>
            ) : null}

            {(
              [
                ["Correctness (weight 40)", correctness, setCorrectness],
                ["Depth (weight 25)", depth, setDepth],
                ["Relevance (weight 20)", relevance, setRelevance],
                ["Clarity (weight 15)", clarity, setClarity],
              ] as const
            ).map(([label, val, setter]) => (
              <div key={label} className="flex flex-col gap-2">
                <div className="text-[14px] font-semibold text-[#141916]">{label}</div>
                <div className="segmented-track grid grid-cols-6 gap-1">
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setter(n)}
                      className={`font-mono py-2 text-[13.5px] cursor-pointer ${
                        val === n ? "segmented-option-active" : "segmented-option"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleLock}
              disabled={saving}
              className="btn-editorial-primary py-3.5 px-6 rounded-full text-[14.5px] font-medium cursor-pointer disabled:opacity-60"
            >
              {saving
                ? "Locking..."
                : current.myRating?.locked
                ? "Update & lock rating →"
                : "Lock rating & next →"}
            </button>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
