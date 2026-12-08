import { DatabaseSync } from "node:sqlite";
import {
  SQL_CHALLENGES,
  PLACEMENT_SCHEMA_DOCS,
  type SqlChallenge,
  type SqlTableSchema,
} from "./sql-catalog";

export { SQL_CHALLENGES, PLACEMENT_SCHEMA_DOCS, type SqlChallenge, type SqlTableSchema };

const SEED_SQL = `
CREATE TABLE students (
  student_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  branch     TEXT NOT NULL,
  cgpa       REAL NOT NULL,
  grad_year  INTEGER NOT NULL
);

CREATE TABLE companies (
  company_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  tier       TEXT NOT NULL,
  domain     TEXT NOT NULL,
  base_lpa   REAL NOT NULL
);

CREATE TABLE applications (
  app_id     INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id),
  company_id INTEGER NOT NULL REFERENCES companies(company_id),
  role       TEXT NOT NULL,
  status     TEXT NOT NULL,
  applied_on TEXT NOT NULL
);

CREATE TABLE interviews (
  interview_id INTEGER PRIMARY KEY,
  app_id       INTEGER NOT NULL REFERENCES applications(app_id),
  round_no     INTEGER NOT NULL,
  subject      TEXT NOT NULL,
  score        INTEGER NOT NULL,
  duration_min INTEGER NOT NULL
);

CREATE INDEX idx_students_branch_cgpa ON students(branch, cgpa DESC);
CREATE INDEX idx_companies_tier ON companies(tier);
CREATE INDEX idx_apps_student_status ON applications(student_id, status);
CREATE INDEX idx_apps_company ON applications(company_id);
CREATE INDEX idx_interviews_app_subject ON interviews(app_id, subject);

INSERT INTO students VALUES
  (1,  'Aarav Sharma',    'CSE', 8.85, 2027),
  (2,  'Diya Verma',      'CSE', 9.20, 2027),
  (3,  'Rohan Kulkarni',  'CSE', 8.40, 2027),
  (4,  'Megha Nair',      'CSE', 8.65, 2027),
  (5,  'Kabir Mehta',     'CSE', 7.90, 2027),
  (6,  'Ananya Iyer',     'IT',  8.95, 2027),
  (7,  'Siddharth Rao',   'IT',  8.50, 2027),
  (8,  'Priya Deshmukh',  'IT',  8.10, 2027),
  (9,  'Arjun Patel',     'IT',  7.75, 2027),
  (10, 'Neha Gupta',      'ECE', 8.60, 2027),
  (11, 'Vikram Joshi',    'ECE', 8.15, 2027),
  (12, 'Ishita Banerjee', 'ECE', 7.80, 2027),
  (13, 'Devansh Singh',   'CSE', 8.55, 2027),
  (14, 'Tanvi Kulkarni',  'ECE', 7.45, 2027);

INSERT INTO companies VALUES
  (1, 'Google',      'SuperDream', 'Cloud & Search', 32.0),
  (2, 'Atlassian',   'SuperDream', 'SaaS DevTools',  28.5),
  (3, 'Amazon',      'SuperDream', 'E-Commerce',     24.0),
  (4, 'Razorpay',    'Dream',      'FinTech',        21.0),
  (5, 'Flipkart',    'Dream',      'E-Commerce',     21.0),
  (6, 'Zerodha',     'Dream',      'FinTech',        18.5),
  (7, 'TCS Digital', 'Core',       'IT Services',     7.5),
  (8, 'Infosys SP',  'Core',       'IT Services',     9.5);

INSERT INTO applications VALUES
  (1,  1, 3, 'SDE Intern',        'OFFER',     '2026-08-10'),
  (2,  1, 4, 'Backend Intern',    'OFFER',     '2026-08-18'),
  (3,  1, 1, 'SWE Intern',        'INTERVIEW', '2026-09-02'),
  (4,  2, 1, 'SWE Intern',        'OFFER',     '2026-08-05'),
  (5,  2, 2, 'Platform Intern',   'OFFER',     '2026-08-14'),
  (6,  3, 5, 'SDE-1',             'REJECTED',  '2026-08-20'),
  (7,  3, 7, 'Systems Engineer',  'OFFER',     '2026-09-01'),
  (8,  4, 4, 'Full-Stack Intern', 'OFFER',     '2026-08-19'),
  (9,  4, 6, 'Backend Intern',    'INTERVIEW', '2026-09-04'),
  (10, 5, 7, 'Systems Engineer',  'OA',        '2026-09-05'),
  (11, 6, 2, 'SDE Intern',        'OFFER',     '2026-08-15'),
  (12, 6, 3, 'SDE Intern',        'OFFER',     '2026-08-21'),
  (13, 6, 5, 'SDE Intern',        'REJECTED',  '2026-08-29'),
  (14, 7, 5, 'Backend Intern',    'OFFER',     '2026-08-22'),
  (15, 7, 8, 'Specialist Prog',   'OFFER',     '2026-09-03'),
  (16, 8, 8, 'Specialist Prog',   'INTERVIEW', '2026-09-06'),
  (17, 9, 7, 'Systems Engineer',  'REJECTED',  '2026-09-08'),
  (18, 10, 6, 'Systems Intern',   'OFFER',     '2026-08-27'),
  (19, 10, 3, 'SDE Intern',       'REJECTED',  '2026-09-01'),
  (20, 11, 8, 'Specialist Prog',  'OFFER',     '2026-09-10'),
  (21, 13, 4, 'Backend Intern',   'INTERVIEW', '2026-09-11'),
  (22, 13, 6, 'SDE Intern',       'OA',        '2026-09-12');
-- Note: students 12 (Ishita) and 14 (Tanvi) have 0 applications (for LEFT JOIN anti-join challenge!)

INSERT INTO interviews VALUES
  (1,  1,  1, 'DBMS',     84, 20),
  (2,  1,  2, 'OS',       78, 20),
  (3,  2,  1, 'DBMS',     88, 15),
  (4,  2,  2, 'CN',       81, 15),
  (5,  3,  1, 'DSA',      79, 25),
  (6,  4,  1, 'DSA',      94, 25),
  (7,  4,  2, 'OS',       90, 20),
  (8,  5,  1, 'OOPs',     89, 20),
  (9,  5,  2, 'DBMS',     86, 20),
  (10, 6,  1, 'CN',       61, 15),
  (11, 7,  1, 'OOPs',     74, 15),
  (12, 8,  1, 'Frontend', 85, 20),
  (13, 9,  1, 'OS',       79, 20),
  (14, 11, 1, 'DBMS',     87, 20),
  (15, 12, 1, 'DSA',      83, 25),
  (16, 13, 1, 'Frontend', 66, 15),
  (17, 14, 1, 'DBMS',     80, 15),
  (18, 16, 1, 'CN',       72, 15),
  (19, 18, 1, 'OS',       82, 20),
  (20, 19, 1, 'CN',       58, 15);
`;

const FORBIDDEN_SQL_PATTERN =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|BEGIN|COMMIT|ROLLBACK|SAVEPOINT)\b/i;

export interface SqlExecutionOutput {
  ok: boolean;
  error?: string;
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  truncated: boolean;
  executionMs: number;
  queryPlan: { id: number; parent: number; detail: string }[];
  usesIndex: boolean;
  hasFullScan: boolean;
  challengeVerification?: {
    passed: boolean;
    message: string;
    expectedRowCount: number;
  };
}

function stripLeadingComments(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .trim();
}

function normalizeRows(rows: Record<string, unknown>[], orderMatters: boolean): string {
  // Normalize column values independent of alias case by using ordered values per row
  const normalized = rows.map((row) =>
    Object.values(row).map((v) => {
      if (typeof v === "number") return Number(v.toFixed(4));
      return v === null || v === undefined ? null : String(v).trim();
    })
  );
  if (!orderMatters) {
    normalized.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  return JSON.stringify(normalized);
}

export function executeSandboxedSql(rawSql: string, challengeId?: string): SqlExecutionOutput {
  const cleaned = stripLeadingComments(rawSql).replace(/;+\s*$/, "").trim();
  if (!cleaned) {
    return {
      ok: false,
      error: "Write a SELECT query before executing.",
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      executionMs: 0,
      queryPlan: [],
      usesIndex: false,
      hasFullScan: false,
    };
  }

  // Block multi-statement queries
  if (cleaned.includes(";")) {
    return {
      ok: false,
      error: "Only a single read-only SELECT (or WITH ... SELECT) statement is permitted.",
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      executionMs: 0,
      queryPlan: [],
      usesIndex: false,
      hasFullScan: false,
    };
  }

  if (!/^(SELECT|WITH)\b/i.test(cleaned) || FORBIDDEN_SQL_PATTERN.test(cleaned)) {
    return {
      ok: false,
      error: "Sandbox is strictly read-only: only SELECT / WITH queries are permitted (DDL/DML blocked).",
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      executionMs: 0,
      queryPlan: [],
      usesIndex: false,
      hasFullScan: false,
    };
  }

  const db = new DatabaseSync(":memory:");
  try {
    db.exec(SEED_SQL);

    const started = performance.now();
    const rawRows = db.prepare(cleaned).all() as Record<string, unknown>[];
    const executionMs = Number((performance.now() - started).toFixed(2));

    const planRows = db.prepare(`EXPLAIN QUERY PLAN ${cleaned}`).all() as {
      id: number;
      parent: number;
      detail: string;
    }[];

    const queryPlan = planRows.map((p) => ({
      id: Number(p.id),
      parent: Number(p.parent),
      detail: String(p.detail),
    }));

    const planText = queryPlan.map((p) => p.detail).join(" | ");
    const usesIndex = /\bUSING\s+(COVERING\s+)?INDEX\b|\bINTEGER PRIMARY KEY\b/i.test(planText);
    const hasFullScan = /\bSCAN\s+\w+/i.test(planText) && !/\bSCAN\s+SUBQUERY\b/i.test(planText);

    const truncated = rawRows.length > 100;
    const rows = rawRows.slice(0, 100);
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    let challengeVerification: SqlExecutionOutput["challengeVerification"];
    if (challengeId) {
      const challenge = SQL_CHALLENGES.find((c) => c.id === challengeId);
      if (challenge) {
        const expectedRows = db.prepare(challenge.solutionSql).all() as Record<string, unknown>[];
        const actualNorm = normalizeRows(rawRows, Boolean(challenge.orderMatters));
        const expectedNorm = normalizeRows(expectedRows, Boolean(challenge.orderMatters));
        const rowsMatch = actualNorm === expectedNorm;
        const indexSatisfied = !challenge.requiresIndex || (usesIndex && !hasFullScan);
        const passed = rowsMatch && indexSatisfied;

        challengeVerification = {
          passed,
          expectedRowCount: expectedRows.length,
          message: passed
            ? challenge.requiresIndex
              ? `Optimization passed! Returned all ${expectedRows.length} expected row(s) via B-Tree index with zero full table scan.`
              : `Challenge passed! Returned all ${expectedRows.length} expected row(s) cleanly.`
            : rowsMatch && !indexSatisfied
            ? "Output rows are correct, but EXPLAIN QUERY PLAN still shows a Full Table Scan! Rewrite the WHERE clause so SQLite uses the B-Tree index."
            : rawRows.length !== expectedRows.length
            ? `Not quite yet: expected ${expectedRows.length} row(s), but your query returned ${rawRows.length} row(s).`
            : "Row count matches, but column values or sort order differ from the expected output.",
        };
      }
    }

    return {
      ok: true,
      columns,
      rows,
      rowCount: rawRows.length,
      truncated,
      executionMs,
      queryPlan,
      usesIndex,
      hasFullScan,
      challengeVerification,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "SQL syntax or execution error.",
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      executionMs: 0,
      queryPlan: [],
      usesIndex: false,
      hasFullScan: false,
    };
  } finally {
    db.close();
  }
}
