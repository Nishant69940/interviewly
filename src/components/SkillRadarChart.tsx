"use client";

export interface RadarAxis {
  label: string;
  shortLabel: string;
  score: number | null; // 0..100 or null if unattempted
  attempts: number;
}

export function SkillRadarChart({ axes }: { axes: RadarAxis[] }) {
  const cx = 180;
  const cy = 165;
  const maxR = 112;
  const count = axes.length;

  const angleFor = (idx: number) => (Math.PI * 2 * idx) / count - Math.PI / 2;

  const pointAt = (idx: number, pct: number) => {
    const a = angleFor(idx);
    const r = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
    return {
      x: Number((cx + r * Math.cos(a)).toFixed(2)),
      y: Number((cy + r * Math.sin(a)).toFixed(2)),
    };
  };

  const rings = [25, 50, 75, 100];

  const dataPoints = axes.map((ax, i) => pointAt(i, ax.score ?? 10));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <section className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <div className="font-mono text-[12px] font-semibold tracking-[0.06em] text-[#113D2E]">
          {count}-AXIS PLACEMENT READINESS RADAR
        </div>
        <p className="text-[13px] text-[#4C544F]">
          Visual shape of your mastery across all {count} core CS &amp; LLD interview tracks.
        </p>
      </div>

      <svg
        viewBox="0 0 360 330"
        role="img"
        aria-label={`${count}-axis CS & LLD mastery radar chart`}
        className="w-full max-w-[340px] h-auto mx-auto block"
      >
        {/* Concentric grid polygons */}
        {rings.map((ring) => {
          const pts = axes
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
          return (
            <polygon
              key={ring}
              points={pts}
              fill={ring === 100 ? "#F8FAF9" : "none"}
              stroke="#DCE3DF"
              strokeWidth="1"
            />
          );
        })}

        {/* Spokes */}
        {axes.map((ax, i) => {
          const outer = pointAt(i, 100);
          const lbl = pointAt(i, 124);
          return (
            <g key={ax.shortLabel}>
              <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#DCE3DF" strokeWidth="1" />
              <text
                x={lbl.x}
                y={Number((lbl.y + 4).toFixed(2))}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#141916"
                fontFamily="JetBrains Mono, monospace"
              >
                {ax.shortLabel}
              </text>
              <text
                x={lbl.x}
                y={Number((lbl.y + 17).toFixed(2))}
                textAnchor="middle"
                fontSize="10"
                fill={ax.score !== null ? "#113D2E" : "#8A9991"}
                fontFamily="JetBrains Mono, monospace"
              >
                {ax.score !== null ? `${ax.score}` : "—"}
              </text>
            </g>
          );
        })}

        {/* Ring numeric labels placed offset right to stay completely clear of top vertex */}
        {[50, 75].map((ring) => (
          <text
            key={ring}
            x={cx + 8}
            y={cy - (ring / 100) * maxR + 4}
            fontSize="9"
            fill="#6B7A72"
            fontFamily="JetBrains Mono, monospace"
          >
            {ring}
          </text>
        ))}

        {/* Mastery Area Polygon */}
        <polygon
          points={polygonStr}
          fill="#0D4A38"
          fillOpacity="0.16"
          stroke="#0D4A38"
          strokeWidth="2"
        />

        {/* Vertex Dots */}
        {dataPoints.map((pt, i) => {
          const ax = axes[i];
          return (
            <circle
              key={ax.shortLabel}
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              fill={ax.score !== null ? "#0D4A38" : "#CBD5CF"}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              aria-label={`${ax.label}: ${ax.score !== null ? `${ax.score}/100 (${ax.attempts} mocks)` : "Not attempted yet"}`}
            />
          );
        })}
      </svg>
    </section>
  );
}
