"use client";

export interface DisagreementRow {
  studyOrder: number;
  topicTitle: string;
  aiScore: number;
  raterAScore: number;
  raterBScore: number;
  humanMean: number;
  absDelta: number;
}

export function StudyConfusionMatrix({
  unlocked,
  matrix,
  disagreements,
  labelA,
  labelB,
}: {
  unlocked: boolean;
  matrix: number[][]; // 6x6 counts for scores 0..5
  disagreements: DisagreementRow[];
  labelA: string;
  labelB: string;
}) {
  if (!unlocked) return null;

  const maxCell = Math.max(1, ...matrix.flat());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
      {/* 6x6 Ordinal Confusion Matrix Heatmap (Correctness 0..5) */}
      <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            ORDINAL CONFUSION MATRIX HEATMAP (0 – 5 SCALE)
          </div>
          <p className="text-[13px] text-[#4C544F]">
            Rows: <strong>{labelA}</strong> · Columns: <strong>{labelB}</strong> (Correctness axis; exact agreement lies on the green diagonal).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono text-[12px] text-center">
            <thead>
              <tr>
                <th className="p-2 text-left text-[10px] text-[#4C544F]">A \ B</th>
                {[0, 1, 2, 3, 4, 5].map((col) => (
                  <th key={col} className="p-2 text-[#4C544F] font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <tr key={row}>
                  <td className="p-2 text-left font-semibold text-[#4C544F]">{row}</td>
                  {[0, 1, 2, 3, 4, 5].map((col) => {
                    const count = matrix[row]?.[col] ?? 0;
                    const isDiag = row === col;
                    const intensity = count / maxCell;
                    const bg =
                      count === 0
                        ? "#FAFCFB"
                        : isDiag
                        ? `rgba(13, 74, 56, ${0.18 + intensity * 0.72})`
                        : `rgba(180, 83, 9, ${0.14 + intensity * 0.55})`;
                    const textColor =
                      count > 0 && intensity > 0.55 && isDiag ? "#FFFFFF" : "#111614";

                    return (
                      <td
                        key={col}
                        style={{ backgroundColor: bg, color: textColor }}
                        className="p-2.5 border border-[#141916]/[0.09] font-semibold"
                        title={`Rater A = ${row}, Rater B = ${col}: ${count} answer(s)`}
                      >
                        {count}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-Answer AI vs Human Disagreement Inspector */}
      <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            TOP AI VS. HUMAN DISAGREEMENT INSPECTOR
          </div>
          <p className="text-[13px] text-[#4C544F]">
            Answers sorted by largest absolute gap (<span className="font-mono">|AI − Mean Human|</span>) for thesis error analysis.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#141916]/[0.12] rounded-lg">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#ECE9E1]/60 border-b border-[#141916]/[0.12] font-mono text-[11px] font-semibold text-[#4C544F]">
                <th className="py-2.5 px-3">ID &amp; TOPIC</th>
                <th className="py-2.5 px-3 text-right">AI</th>
                <th className="py-2.5 px-3 text-right">R-A</th>
                <th className="py-2.5 px-3 text-right">R-B</th>
                <th className="py-2.5 px-3 text-right">Δ GAP</th>
              </tr>
            </thead>
            <tbody>
              {disagreements.slice(0, 7).map((d) => (
                <tr key={d.studyOrder} className="border-b border-[#141916]/[0.09] last:border-b-0">
                  <td className="py-2.5 px-3 text-[#141916]">
                    <span className="font-mono text-[11px] text-[#4C544F] mr-1.5">
                      #{100 + d.studyOrder}
                    </span>
                    <span className="font-medium">{d.topicTitle}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#141916]">
                    {d.aiScore}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#4C544F]">{d.raterAScore}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#4C544F]">{d.raterBScore}</td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono font-semibold ${
                      d.absDelta <= 10
                        ? "text-[#113D2E]"
                        : d.absDelta <= 20
                        ? "text-[#9E5316]"
                        : "text-[#B91C1C]"
                    }`}
                  >
                    {d.absDelta.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
