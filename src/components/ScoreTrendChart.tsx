"use client";

export interface TrendPoint {
  id: string;
  score: number;
  subjectLabel: string;
  dateLabel: string;
}

export function ScoreTrendChart({ points }: { points: TrendPoint[] }) {
  const width = 560;
  const height = 216;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (i: number) => {
    if (points.length <= 1) return Number((padLeft + plotW / 2).toFixed(1));
    return Number((padLeft + (i / (points.length - 1)) * plotW).toFixed(1));
  };
  const yFor = (score: number) => {
    const clamped = Math.max(0, Math.min(100, score));
    return Number((padTop + ((100 - clamped) / 100) * plotH).toFixed(1));
  };

  const coords = points.map((p, i) => ({
    ...p,
    x: xFor(i),
    y: yFor(p.score),
  }));

  // Smooth monotone-friendly cubic spline path
  let linePath = "";
  let areaPath = "";
  if (coords.length === 1) {
    linePath = `M ${coords[0].x} ${coords[0].y}`;
  } else if (coords.length > 1) {
    linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const cx = Number(((p0.x + p1.x) / 2).toFixed(1));
      linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    const baseY = Number((padTop + plotH).toFixed(1));
    areaPath = `${linePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`;
  }

  const delta =
    points.length >= 2 ? points[points.length - 1].score - points[0].score : null;

  return (
    <section className="flex-1 p-7 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            CALIBRATION TREND · LAST {points.length} MOCK{points.length === 1 ? "" : "S"}
          </span>
          <span className="text-[13px] text-[#4C544F]">
            Weighted rubric progression across recent timed rounds
          </span>
        </div>
        {delta !== null ? (
          <span
            className={`font-mono text-[12px] font-semibold px-3 py-1 rounded-full tabular-nums ${
              delta >= 0
                ? "bg-[#E4EEE9] text-[#113D2E]"
                : "bg-[#F8F1E7] text-[#9E5316]"
            }`}
          >
            {delta >= 0 ? "+" : ""}
            {delta} pts since first
          </span>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Mock interview score trend line chart"
        className="w-full h-auto block overflow-visible"
      >
        <defs>
          <linearGradient id="trendWash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#113D2E" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#113D2E" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Precision horizontal dashed reference rules */}
        {[25, 50, 75, 100].map((val) => {
          const y = yFor(val);
          return (
            <g key={val}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#141916"
                strokeOpacity={val === 100 ? 0.08 : 0.1}
                strokeWidth="1"
                strokeDasharray={val === 50 || val === 75 ? "3 4" : undefined}
              />
              <text
                x={padLeft - 8}
                y={Number((y + 3.5).toFixed(1))}
                textAnchor="end"
                fontSize="10"
                fill="#6B756F"
                fontFamily="JetBrains Mono, monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Baseline axis rule */}
        <line
          x1={padLeft}
          y1={Number((padTop + plotH).toFixed(1))}
          x2={width - padRight}
          y2={Number((padTop + plotH).toFixed(1))}
          stroke="#141916"
          strokeOpacity="0.16"
          strokeWidth="1"
        />

        {/* Soft botanical wash under curve */}
        {areaPath ? <path d={areaPath} fill="url(#trendWash)" /> : null}

        {/* Smooth primary spline */}
        {coords.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke="#113D2E"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {/* Nodes, Score Readouts & Axis Labels */}
        {coords.map((pt, i) => {
          const isLatest = i === coords.length - 1;
          return (
            <g key={pt.id}>
              {/* Subtle vertical guide tick */}
              <line
                x1={pt.x}
                y1={pt.y}
                x2={pt.x}
                y2={Number((padTop + plotH).toFixed(1))}
                stroke="#113D2E"
                strokeOpacity={isLatest ? 0.22 : 0.08}
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              {isLatest ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="9.5"
                  fill="#113D2E"
                  fillOpacity="0.12"
                />
              ) : null}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isLatest ? "5.2" : "4.2"}
                fill={isLatest ? "#113D2E" : "#FCFBFA"}
                stroke="#113D2E"
                strokeWidth="2"
                aria-label={`${pt.subjectLabel} (${pt.dateLabel}): ${pt.score}/100`}
              />
              <text
                x={pt.x}
                y={Number((pt.y - 12).toFixed(1))}
                textAnchor="middle"
                fontSize={isLatest ? "12" : "11"}
                fontWeight={isLatest ? "700" : "600"}
                fill={isLatest ? "#113D2E" : "#4C544F"}
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.score}
              </text>
              <text
                x={pt.x}
                y={Number((padTop + plotH + 18).toFixed(1))}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#141916"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.subjectLabel}
              </text>
              <text
                x={pt.x}
                y={Number((padTop + plotH + 32).toFixed(1))}
                textAnchor="middle"
                fontSize="9.5"
                fill="#6B756F"
                fontFamily="JetBrains Mono, monospace"
              >
                {pt.dateLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
