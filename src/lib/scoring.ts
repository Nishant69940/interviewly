export const RUBRIC_WEIGHTS = {
  correctness: 40,
  depth: 25,
  relevance: 20,
  clarity: 15,
} as const;

export interface RubricScores {
  correctness: number; // 0..5
  depth: number;       // 0..5
  relevance: number;   // 0..5
  clarity: number;     // 0..5
}

export function clampAxis(value: number): number {
  const rounded = Math.round(value);
  if (rounded < 0) return 0;
  if (rounded > 5) return 5;
  return rounded;
}

/**
 * Deterministic weighted rubric calculation:
 * total = round((correctness / 5) * 40 + (depth / 5) * 25 + (relevance / 5) * 20 + (clarity / 5) * 15)
 */
export function computeWeightedTotal(scores: RubricScores): number {
  const c = clampAxis(scores.correctness);
  const d = clampAxis(scores.depth);
  const r = clampAxis(scores.relevance);
  const cl = clampAxis(scores.clarity);

  const exact =
    (c / 5) * RUBRIC_WEIGHTS.correctness +
    (d / 5) * RUBRIC_WEIGHTS.depth +
    (r / 5) * RUBRIC_WEIGHTS.relevance +
    (cl / 5) * RUBRIC_WEIGHTS.clarity;

  return Math.round(exact);
}

export function computeAxisPoints(scores: RubricScores) {
  return {
    correctness: Math.round((clampAxis(scores.correctness) / 5) * RUBRIC_WEIGHTS.correctness),
    depth: Math.round((clampAxis(scores.depth) / 5) * RUBRIC_WEIGHTS.depth),
    relevance: Math.round((clampAxis(scores.relevance) / 5) * RUBRIC_WEIGHTS.relevance),
    clarity: Math.round((clampAxis(scores.clarity) / 5) * RUBRIC_WEIGHTS.clarity),
  };
}

/**
 * Single source of truth for session-level rubric summary.
 * Used identically by backend persistence (Dashboard/Progress) and ReportView so
 * `MockSession.totalScore` ALWAYS equals `sum(avgAxis / 5 * weight)` with zero rounding drift.
 */
export function computeSessionSummary(scoredTurns: RubricScores[]) {
  if (scoredTurns.length === 0) {
    const zero: RubricScores = { correctness: 0, depth: 0, relevance: 0, clarity: 0 };
    return {
      avgAxes: zero,
      axisPoints: computeAxisPoints(zero),
      totalScore: 0,
    };
  }

  const avgAxes: RubricScores = {
    correctness: Math.round(
      scoredTurns.reduce((s, t) => s + clampAxis(t.correctness), 0) / scoredTurns.length
    ),
    depth: Math.round(
      scoredTurns.reduce((s, t) => s + clampAxis(t.depth), 0) / scoredTurns.length
    ),
    relevance: Math.round(
      scoredTurns.reduce((s, t) => s + clampAxis(t.relevance), 0) / scoredTurns.length
    ),
    clarity: Math.round(
      scoredTurns.reduce((s, t) => s + clampAxis(t.clarity), 0) / scoredTurns.length
    ),
  };

  return {
    avgAxes,
    axisPoints: computeAxisPoints(avgAxes),
    totalScore: computeWeightedTotal(avgAxes),
  };
}

/**
 * Grounded Evidence Validator:
 * Ensures the AI's quotedEvidence actually appears in the candidate's transcript
 * (case-insensitive, normalized whitespace). Prevents hallucinated quotes.
 */
export function verifyQuotedEvidence(transcript: string, quote: string): boolean {
  const cleanQuote = quote.replace(/^["'“”]+|["'“”]+$/g, "").trim().toLowerCase().replace(/\s+/g, " ");
  if (cleanQuote.length < 8) return false;
  const cleanTranscript = transcript.trim().toLowerCase().replace(/\s+/g, " ");
  return cleanTranscript.includes(cleanQuote);
}

/**
 * Statistical helpers for the Blind Inter-Rater Reliability Study (Page 16)
 */
export function computeMAE(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  const sum = a.reduce((acc, val, i) => acc + Math.abs(val - b[i]), 0);
  return Number((sum / a.length).toFixed(3));
}

export function computePearsonR(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 2 || n !== y.length) return 0;
  const meanX = x.reduce((s, v) => s + v, 0) / n;
  const meanY = y.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return 0;
  return Number((num / Math.sqrt(denX * denY)).toFixed(3));
}

/**
 * Quadratic Weighted Cohen's Kappa for ordinal 0..5 ratings
 */
export function computeQuadraticWeightedKappa(a: number[], b: number[], maxScale = 5): number {
  const n = a.length;
  if (n === 0 || n !== b.length) return 0;
  const k = maxScale + 1;
  const O = Array.from({ length: k }, () => Array(k).fill(0));
  const histA = Array(k).fill(0);
  const histB = Array(k).fill(0);

  for (let i = 0; i < n; i++) {
    const ra = clampAxis(a[i]);
    const rb = clampAxis(b[i]);
    O[ra][rb] += 1;
    histA[ra] += 1;
    histB[rb] += 1;
  }

  let num = 0;
  let den = 0;
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const w = ((i - j) * (i - j)) / (maxScale * maxScale);
      const expected = (histA[i] * histB[j]) / n;
      num += w * O[i][j];
      den += w * expected;
    }
  }
  if (den === 0) return 1;
  return Number((1 - num / den).toFixed(3));
}
