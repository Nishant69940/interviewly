import { describe, it, expect } from "vitest";
import { prisma } from "./prisma";
import { computeSessionSummary, computeWeightedTotal } from "./scoring";

describe("Database Integrity & Seeded Content Verification", () => {
  it("contains all 7 core placement & LLD subjects and 42 enriched topics", async () => {
    const subjects = await prisma.subject.findMany({ include: { topics: true } });
    expect(subjects.length).toBe(7);
    const slugs = subjects.map((s) => s.slug).sort();
    expect(slugs).toEqual(["cn", "dbms", "dsa", "frontend", "lld", "oops", "os"]);

    const totalTopics = subjects.reduce((sum, s) => sum + s.topics.length, 0);
    expect(totalTopics).toBe(42);
  });

  it("contains 110 curated technical & incident questions with non-empty model answers & key points", async () => {
    const questions = await prisma.question.findMany();
    expect(questions.length).toBeGreaterThanOrEqual(110);
    for (const q of questions) {
      expect(q.prompt.length).toBeGreaterThanOrEqual(20);
      expect(q.modelAnswer.length).toBeGreaterThanOrEqual(30);
      const pts = JSON.parse(q.keyPointsJson);
      expect(Array.isArray(pts) && pts.length >= 2).toBe(true);
    }
  });

  it("enforces exact totalScore consistency across all completed sessions in DB", async () => {
    const sessions = await prisma.mockSession.findMany({
      where: { status: { not: "ACTIVE" } },
      include: { turns: { include: { score: true } } },
    });
    expect(sessions.length).toBeGreaterThan(0);

    for (const s of sessions) {
      const scored = s.turns
        .map((t) => t.score)
        .filter((sc): sc is NonNullable<typeof sc> => Boolean(sc && sc.status === "SCORED"));
      for (const sc of scored) {
        expect(sc.weightedTotal).toBe(
          computeWeightedTotal({
            correctness: sc.correctness,
            depth: sc.depth,
            relevance: sc.relevance,
            clarity: sc.clarity,
          })
        );
      }
      if (scored.length > 0 && s.totalScore !== null) {
        const expected = computeSessionSummary(scored).totalScore;
        expect(s.totalScore).toBe(expected);
      }
    }
  });

  it("has all 3 roles (STUDENT, RATER, ADMIN) seeded cleanly", async () => {
    const users = await prisma.user.findMany();
    const roles = new Set(users.map((u) => u.role));
    expect(roles.has("STUDENT")).toBe(true);
    expect(roles.has("RATER")).toBe(true);
    expect(roles.has("ADMIN")).toBe(true);
  });
});
