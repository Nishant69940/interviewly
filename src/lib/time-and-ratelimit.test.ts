import { describe, it, expect, beforeEach } from "vitest";
import { getStartOfTodayIST } from "./time";
import { checkRateLimit, resetRateLimits } from "./rate-limit";
import { computeSessionSummary } from "./scoring";

describe("IST Daily Reset Helper", () => {
  it("computes 00:00 IST (18:30 previous UTC day) correctly", () => {
    // 2026-11-25 10:00 IST = 2026-11-25T04:30:00Z -> Start of IST day is 2026-11-24T18:30:00Z
    const morning = new Date("2026-11-25T04:30:00.000Z");
    expect(getStartOfTodayIST(morning).toISOString()).toBe("2026-11-24T18:30:00.000Z");

    // 2026-11-25 00:15 IST = 2026-11-24T18:45:00Z -> Start of IST day is still 2026-11-24T18:30:00Z
    const justAfterMidnightIST = new Date("2026-11-24T18:45:00.000Z");
    expect(getStartOfTodayIST(justAfterMidnightIST).toISOString()).toBe("2026-11-24T18:30:00.000Z");
  });
});

describe("Login Rate Limiter", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to maxRequests and blocks excess until window slides", () => {
    const t0 = 1_000_000;
    expect(checkRateLimit("k1", 2, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 60_000, t0 + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("k1", 2, 60_000, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // After window passes, allowed again
    expect(checkRateLimit("k1", 2, 60_000, t0 + 61_000).allowed).toBe(true);
  });
});

describe("Consistent Session Summary Math", () => {
  it("always produces a totalScore identical to sum(avgAxis / 5 * weight)", () => {
    const turns = [
      { correctness: 4, depth: 3, relevance: 5, clarity: 4 },
      { correctness: 3, depth: 3, relevance: 4, clarity: 4 },
    ];
    const summary = computeSessionSummary(turns);
    const sumOfPts =
      summary.axisPoints.correctness +
      summary.axisPoints.depth +
      summary.axisPoints.relevance +
      summary.axisPoints.clarity;
    expect(summary.totalScore).toBe(sumOfPts);
  });
});
