import { describe, it, expect } from "vitest";
import {
  computeWeightedTotal,
  computeAxisPoints,
  verifyQuotedEvidence,
  computeMAE,
  computePearsonR,
  computeQuadraticWeightedKappa,
} from "./scoring";

describe("Deterministic Rubric Scoring", () => {
  it("computes exact sample report score: 4/5, 3/5, 5/5, 4/5 = 79", () => {
    const scores = { correctness: 4, depth: 3, relevance: 5, clarity: 4 };
    expect(computeWeightedTotal(scores)).toBe(79);
    expect(computeAxisPoints(scores)).toEqual({
      correctness: 32,
      depth: 15,
      relevance: 20,
      clarity: 12,
    });
  });

  it("handles boundary values 0 and 5 cleanly", () => {
    expect(computeWeightedTotal({ correctness: 0, depth: 0, relevance: 0, clarity: 0 })).toBe(0);
    expect(computeWeightedTotal({ correctness: 5, depth: 5, relevance: 5, clarity: 5 })).toBe(100);
  });

  it("clamps out-of-range LLM scores to 0..5", () => {
    expect(computeWeightedTotal({ correctness: 7, depth: -2, relevance: 5, clarity: 5 })).toBe(75);
  });
});

describe("Grounded Evidence Validator", () => {
  it("verifies exact substring regardless of case or extra spaces", () => {
    const transcript = "In a B+ Tree, leaf nodes are sorted and linked sequentially for range scans.";
    expect(verifyQuotedEvidence(transcript, '"leaf nodes are sorted and linked sequentially"')).toBe(true);
    expect(verifyQuotedEvidence(transcript, '"hash buckets use linked lists for range scans"')).toBe(false);
  });
});

describe("Inter-Rater Reliability Metrics (Study Results)", () => {
  it("computes MAE, Pearson r, and Quadratic Weighted Kappa accurately", () => {
    expect(computeMAE([4, 3, 5, 4], [4, 4, 5, 3])).toBe(0.5);
    expect(computePearsonR([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])).toBe(1);
    expect(computeQuadraticWeightedKappa([4, 3, 5, 2, 4], [4, 3, 5, 2, 4])).toBe(1);
    expect(computeQuadraticWeightedKappa([4, 3, 5, 2, 4], [4, 4, 5, 2, 3])).toBeGreaterThan(0.7);
  });
});
