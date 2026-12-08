import { describe, it, expect } from "vitest";
import { deflateSync } from "node:zlib";
import {
  computeTfIdfCosine,
  evaluateConceptCoverage,
  analyzeDelivery,
  annotateTranscript,
} from "./nlp-analytics";
import { extractTextFromPdfBuffer, analyzeResumeText } from "./pdf-parser";
import { executeSandboxedSql, SQL_CHALLENGES } from "./sql-sandbox";
import { evaluateAnswer, generateFollowUpQuestion } from "./llm";

describe("Path A+ Engines: Hybrid NLP, PDF Resume Parser & Sandboxed SQL Lab", () => {
  it("computes meaningful TF-IDF cosine similarity & per-keypoint concept coverage", () => {
    const keyPoints = [
      "B+ Trees link leaf pages sequentially for fast range scans",
      "High internal node fan-out keeps disk I/O shallow",
      "Hash indexes only support exact equality lookups",
    ];
    const strong =
      "B+ Trees keep only routing keys in internal nodes for high fan-out and link leaf pages sequentially for fast range scans, whereas hash indexes only support exact equality lookups.";
    const weak = "Databases store information in files on a server computer.";

    const strongCos = computeTfIdfCosine(strong, keyPoints.join(" "));
    const weakCos = computeTfIdfCosine(weak, keyPoints.join(" "));
    expect(strongCos).toBeGreaterThan(weakCos);
    expect(strongCos).toBeGreaterThan(0.35);

    const cov = evaluateConceptCoverage(strong, keyPoints);
    expect(cov.filter((c) => c.status === "hit").length).toBeGreaterThanOrEqual(2);
  });

  it("detects filler words, domain terms, WPM, and annotates transcript spans cleanly", () => {
    const sample =
      "Um basically a B+ Tree uses linked leaf nodes and like high fan-out to prevent slow disk scans.";
    const delivery = analyzeDelivery(sample, 10);
    expect(delivery.fillerCount).toBeGreaterThanOrEqual(2);
    expect(delivery.technicalTermCount).toBeGreaterThanOrEqual(2);
    expect(delivery.estimatedWpm).toBeGreaterThan(50);

    const spans = annotateTranscript(sample, ["linked leaf nodes", "high fan-out"]);
    expect(spans.some((s) => s.kind === "concept")).toBe(true);
    expect(spans.some((s) => s.kind === "filler")).toBe(true);
  });

  it("extracts text from a compressed FlateDecode PDF buffer & builds tailored grilling questions", () => {
    const pdfStream = "BT /F1 12 Tf (Built CampusPay using Node.js, PostgreSQL, Redis, and React with B-Tree indexing.) Tj ET";
    const compressed = deflateSync(Buffer.from(pdfStream, "latin1"));
    const syntheticPdf = Buffer.concat([
      Buffer.from("%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n", "latin1"),
      compressed,
      Buffer.from("\nendstream\nendobj\n%%EOF", "latin1"),
    ]);

    const extracted = extractTextFromPdfBuffer(syntheticPdf);
    expect(extracted).toContain("PostgreSQL");
    expect(extracted).toContain("Redis");

    const profile = analyzeResumeText(extracted);
    expect(profile.skills.databases).toContain("PostgreSQL");
    expect(profile.skills.databases).toContain("Redis");
    expect(profile.skills.frameworks).toContain("React");
    expect(profile.tailoredQuestions.length).toBeGreaterThanOrEqual(2);
  });

  it("passes all 12 SQL Lab placement challenges & enforces index scans on optimization challenges", () => {
    expect(SQL_CHALLENGES.length).toBe(12);

    for (const ch of SQL_CHALLENGES) {
      const res = executeSandboxedSql(ch.solutionSql, ch.id);
      expect(res.ok, `Challenge ${ch.id} failed: ${res.error}`).toBe(true);
      expect(res.challengeVerification?.passed, `Challenge ${ch.id} mismatch`).toBe(true);
      expect(res.queryPlan.length).toBeGreaterThan(0);
    }

    // Challenges #11 & #12 must REJECT their slow full-scan starterSql despite matching rows
    for (const optId of ["fix-non-sargable-scan", "fix-offer-lookup-scan"]) {
      const ch = SQL_CHALLENGES.find((c) => c.id === optId)!;
      const slowRes = executeSandboxedSql(ch.starterSql, ch.id);
      expect(slowRes.ok).toBe(true);
      expect(slowRes.hasFullScan).toBe(true);
      expect(slowRes.challengeVerification?.passed).toBe(false);
      expect(slowRes.challengeVerification?.message).toContain("Full Table Scan");

      const fastRes = executeSandboxedSql(ch.solutionSql, ch.id);
      expect(fastRes.ok).toBe(true);
      expect(fastRes.usesIndex).toBe(true);
      expect(fastRes.hasFullScan).toBe(false);
      expect(fastRes.challengeVerification?.passed).toBe(true);
    }
  });

  it("gracefully degrades from live LLM failure to Hybrid NLP engine without throwing", async () => {
    const prevMode = process.env.LLM_MODE;
    const prevKey = process.env.LLM_API_KEY;
    const prevBase = process.env.LLM_BASE_URL;
    try {
      process.env.LLM_MODE = "live";
      process.env.LLM_API_KEY = "invalid-test-key";
      process.env.LLM_BASE_URL = "http://127.0.0.1:1/v1";

      const score = await evaluateAnswer({
        subjectName: "DBMS",
        questionText: "Explain B+ Tree indexing.",
        keyPoints: ["Sequential linked leaf nodes", "High internal fan-out"],
        answerText:
          "B+ Trees keep routing keys in internal nodes for high fan-out and link leaf pages sequentially for range scans.",
      });
      expect(score.usedFallback).toBe(true);
      expect(score.evaluatorLabel).toBe("Hybrid NLP (Fallback)");
      expect(score.weightedTotal).toBeGreaterThan(40);

      const followUp = await generateFollowUpQuestion({
        subjectName: "DBMS",
        targetRole: "SDE Intern",
        difficulty: "MEDIUM",
        previousQuestion: "Explain B+ Tree indexing.",
        previousAnswer: "B+ Trees store keys in internal nodes and link leaf pages.",
        turnIndex: 2,
      });
      expect(followUp.usedFallback).toBe(true);
      expect(followUp.questionText.length).toBeGreaterThan(15);
      expect(followUp.questionText).not.toContain("10× production load");
      expect(followUp.topicTitle).toContain("DBMS");

      // Offline mock mode should cleanly report Hybrid NLP without fallback and select LLD probes
      process.env.LLM_MODE = "mock";
      const lldFollowUp = await generateFollowUpQuestion({
        subjectName: "System Design (LLD)",
        targetRole: "Backend Engineer",
        difficulty: "HARD",
        previousQuestion: "Design seat holds for BookMyShow.",
        previousAnswer: "Use two-phase seat hold with TTL and sorted lock order.",
        turnIndex: 2,
      });
      expect(lldFollowUp.topicTitle).toContain("LLD");
      expect(lldFollowUp.questionText.length).toBeGreaterThan(40);
      const offlineScore = await evaluateAnswer({
        subjectName: "DBMS",
        questionText: "Explain B+ Tree indexing.",
        keyPoints: ["Sequential linked leaf nodes", "High internal fan-out"],
        answerText:
          "B+ Trees keep routing keys in internal nodes for high fan-out and link leaf pages sequentially for range scans.",
      });
      expect(offlineScore.usedFallback).toBe(false);
      expect(offlineScore.evaluatorLabel).toBe("Hybrid NLP");
    } finally {
      if (prevMode === undefined) delete process.env.LLM_MODE;
      else process.env.LLM_MODE = prevMode;
      if (prevKey === undefined) delete process.env.LLM_API_KEY;
      else process.env.LLM_API_KEY = prevKey;
      if (prevBase === undefined) delete process.env.LLM_BASE_URL;
      else process.env.LLM_BASE_URL = prevBase;
    }
  });

  it("strictly blocks destructive DDL/DML and multi-statement SQL injection in sandbox", () => {
    for (const bad of [
      "DROP TABLE students",
      "DELETE FROM students WHERE student_id = 1",
      "UPDATE students SET cgpa = 10",
      "SELECT * FROM students; DROP TABLE students",
      "PRAGMA table_info(students)",
    ]) {
      const res = executeSandboxedSql(bad);
      expect(res.ok).toBe(false);
    }
  });
});
