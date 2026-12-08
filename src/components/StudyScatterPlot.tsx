"use client";

export interface ScatterPoint {
  studyOrder: number;
  topicTitle: string;
  humanMean: number;
  aiScore: number;
}

export function StudyScatterPlot({
  unlocked,
  points,
  pearsonR,
  mae,
  completedCount,
  totalCount,
}: {
  unlocked: boolean;
  points: ScatterPoint[];
  pearsonR: string;
  mae: string;
  completedCount: number;
  totalCount: number;
}) {
  // SVG coordinate system: viewBox 0 0 640 360
  const padLeft = 64;
  const padRight = 32;
  const padTop = 26;
  const padBottom = 52;
  const plotW = 640 - padLeft - padRight;
  const plotH = 360 - padTop - padBottom;

  const toX = (val: number) => padLeft + (Math.max(0, Math.min(100, val)) / 100) * plotW;
  const toY = (val: number) => padTop + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const ticks = [0, 25, 50, 75, 100];

  // ±10 pt tolerance corridor polygon along y = x
  const bandPolygon = [
    `${toX(0)},${toY(10)}`,
    `${toX(90)},${toY(100)}`,
    `${toX(100)},${toY(100)}`,
    `${toX(100)},${toY(90)}`,
    `${toX(10)},${toY(0)}`,
    `${toX(0)},${toY(0)}`,
  ].join(" ");

  const withinTen = points.filter((p) => Math.abs(p.aiScore - p.humanMean) <= 10).length;

  return (
    <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
            SCATTER PLOT · AI SCORE VS. MEAN HUMAN SCORE (0 – 100)
          </div>
          <p className="text-[14px] text-[#4C544F]">
            Publication-ready calibration chart comparing automated rubric scores against the average of both blind human raters.
          </p>
        </div>

        {unlocked ? (
          <div className="flex flex-wrap items-center gap-2 font-mono text-[12px]">
            <span className="px-3 py-1.5 rounded bg-[#E4EEE9] text-[#113D2E] font-semibold">
              r = {pearsonR}
            </span>
            <span className="px-3 py-1.5 rounded bg-[#ECE9E1]/65 border border-[#141916]/[0.12] text-[#141916] font-semibold">
              MAE = {mae} pts
            </span>
            <span className="px-3 py-1.5 rounded bg-[#ECE9E1]/65 border border-[#141916]/[0.12] text-[#4C544F]">
              {withinTen}/{points.length} within ±10 pts
            </span>
          </div>
        ) : (
          <span className="font-mono px-3 py-1.5 rounded bg-[#F8F1E7] border border-[#F59E0B] text-[12px] font-semibold text-[#9E5316]">
            Locked ({completedCount}/{totalCount} rated)
          </span>
        )}
      </div>

      {!unlocked ? (
        <div className="p-8 rounded-lg bg-[#ECE9E1]/60 border border-dashed border-[#141916]/[0.12] flex flex-col items-center justify-center text-center gap-2">
          <div className="font-mono text-[13px] font-semibold text-[#141916]">
            SCATTER PLOT HIDDEN TO PRESERVE DOUBLE-BLIND INTEGRITY
          </div>
          <p className="text-[14px] text-[#4C544F] max-w-[560px]">
            Once both human raters finish locking all {totalCount} blind ratings, this chart will automatically plot every anonymized answer against the ideal <span className="font-mono">y = x</span> diagonal for your thesis report.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 360"
              role="img"
              aria-label="Scatter plot of AI score versus mean human score"
              className="w-full max-w-[780px] h-auto mx-auto block"
            >
              {/* Plot background */}
              <rect
                x={padLeft}
                y={padTop}
                width={plotW}
                height={plotH}
                fill="#F8FAF9"
                stroke="#CBD5CF"
                strokeWidth="1"
              />

              {/* ±10 point agreement band */}
              <polygon points={bandPolygon} fill="#E7F0EC" opacity="0.85" />

              {/* Gridlines & Ticks */}
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={padLeft}
                    y1={toY(t)}
                    x2={padLeft + plotW}
                    y2={toY(t)}
                    stroke="#DCE3DF"
                    strokeDasharray={t === 0 ? undefined : "3 3"}
                  />
                  <line
                    x1={toX(t)}
                    y1={padTop}
                    x2={toX(t)}
                    y2={padTop + plotH}
                    stroke="#DCE3DF"
                    strokeDasharray={t === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 10}
                    y={toY(t) + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#3F4A44"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {t}
                  </text>
                  <text
                    x={toX(t)}
                    y={padTop + plotH + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#3F4A44"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {t}
                  </text>
                </g>
              ))}

              {/* Ideal y = x diagonal */}
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(100)}
                y2={toY(100)}
                stroke="#0D4A38"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <text
                x={toX(84)}
                y={toY(92)}
                fontSize="11"
                fill="#0D4A38"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                Ideal y = x
              </text>

              {/* Axis Labels */}
              <text
                x={padLeft + plotW / 2}
                y={348}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="#111614"
              >
                Mean Human Rater Score (0 – 100)
              </text>
              <text
                x={18}
                y={padTop + plotH / 2}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="#111614"
                transform={`rotate(-90 18 ${padTop + plotH / 2})`}
              >
                AI Rubric Score (0 – 100)
              </text>

              {/* Data Points */}
              {points.map((pt) => {
                const diff = Math.abs(pt.aiScore - pt.humanMean);
                const fill = diff <= 10 ? "#0D4A38" : diff <= 20 ? "#B45309" : "#B91C1C";
                return (
                  <circle
                    key={pt.studyOrder}
                    cx={toX(pt.humanMean)}
                    cy={toY(pt.aiScore)}
                    r="5.5"
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    aria-label={`ID #${100 + pt.studyOrder} (${pt.topicTitle}): Mean Human ${pt.humanMean.toFixed(1)} vs AI ${pt.aiScore} (Δ ${diff.toFixed(1)} pts)`}
                  />
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-[12px] text-[#4C544F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#113D2E] inline-block" />
              Within ±10 pts (Strong agreement)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#B45309] inline-block" />
              11–20 pts delta (Moderate drift)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#B91C1C] inline-block" />
              &gt;20 pts delta (Outlier to inspect)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-3 bg-[#E4EEE9] border border-[#113D2E]/40 inline-block" />
              ±10 pt shaded tolerance band
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
