export interface SqlChallenge {
  id: string;
  order: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  title: string;
  conceptTag: string;
  prompt: string;
  hint: string;
  starterSql: string;
  solutionSql: string;
  orderMatters?: boolean;
  requiresIndex?: boolean;
}

export interface SqlTableSchema {
  name: string;
  columns: { name: string; type: string; note?: string }[];
  indexes: string[];
  rowCount: number;
}

export const PLACEMENT_SCHEMA_DOCS: SqlTableSchema[] = [
  {
    name: "students",
    rowCount: 14,
    columns: [
      { name: "student_id", type: "INT", note: "PK" },
      { name: "name", type: "TEXT" },
      { name: "branch", type: "TEXT", note: "CSE | IT | ECE" },
      { name: "cgpa", type: "REAL" },
      { name: "grad_year", type: "INT" },
    ],
    indexes: ["idx_students_branch_cgpa(branch, cgpa DESC)"],
  },
  {
    name: "companies",
    rowCount: 8,
    columns: [
      { name: "company_id", type: "INT", note: "PK" },
      { name: "name", type: "TEXT" },
      { name: "tier", type: "TEXT", note: "Dream | SuperDream | Core" },
      { name: "domain", type: "TEXT" },
      { name: "base_lpa", type: "REAL" },
    ],
    indexes: ["idx_companies_tier(tier)"],
  },
  {
    name: "applications",
    rowCount: 22,
    columns: [
      { name: "app_id", type: "INT", note: "PK" },
      { name: "student_id", type: "INT", note: "FK → students" },
      { name: "company_id", type: "INT", note: "FK → companies" },
      { name: "role", type: "TEXT" },
      { name: "status", type: "TEXT", note: "OFFER | INTERVIEW | OA | REJECTED" },
      { name: "applied_on", type: "TEXT", note: "YYYY-MM-DD" },
    ],
    indexes: ["idx_apps_student_status(student_id, status)", "idx_apps_company(company_id)"],
  },
  {
    name: "interviews",
    rowCount: 20,
    columns: [
      { name: "interview_id", type: "INT", note: "PK" },
      { name: "app_id", type: "INT", note: "FK → applications" },
      { name: "round_no", type: "INT" },
      { name: "subject", type: "TEXT", note: "DBMS | OS | CN | OOPs | DSA | Frontend" },
      { name: "score", type: "INT", note: "0..100" },
      { name: "duration_min", type: "INT" },
    ],
    indexes: ["idx_interviews_app_subject(app_id, subject)"],
  },
];

export const SQL_CHALLENGES: SqlChallenge[] = [
  {
    id: "top-cse-cgpa",
    order: 1,
    difficulty: "EASY",
    title: "Top CSE Students Above 8.5 CGPA",
    conceptTag: "Composite Index Scan",
    prompt:
      "Return the `name` and `cgpa` of all `CSE` students with `cgpa >= 8.5`, ordered by `cgpa` descending. Notice in EXPLAIN QUERY PLAN how the composite index `(branch, cgpa DESC)` avoids sorting!",
    hint: "Filter WHERE branch = 'CSE' AND cgpa >= 8.5 and ORDER BY cgpa DESC.",
    starterSql: `SELECT name, cgpa\nFROM students\nWHERE branch = 'CSE' AND cgpa >= 8.5\nORDER BY cgpa DESC;`,
    solutionSql: `SELECT name, cgpa FROM students WHERE branch = 'CSE' AND cgpa >= 8.5 ORDER BY cgpa DESC;`,
    orderMatters: true,
  },
  {
    id: "avg-lpa-by-tier",
    order: 2,
    difficulty: "EASY",
    title: "Average Package by Company Tier",
    conceptTag: "GROUP BY + Aggregation",
    prompt:
      "For each company `tier`, compute the count of companies (`company_count`) and rounded average base package (`avg_lpa`, rounded to 1 decimal), ordered by `avg_lpa` descending.",
    hint: "Use GROUP BY tier, COUNT(*) AS company_count, and ROUND(AVG(base_lpa), 1) AS avg_lpa.",
    starterSql: `SELECT tier, COUNT(*) AS company_count, ROUND(AVG(base_lpa), 1) AS avg_lpa\nFROM companies\nGROUP BY tier\nORDER BY avg_lpa DESC;`,
    solutionSql: `SELECT tier, COUNT(*) AS company_count, ROUND(AVG(base_lpa), 1) AS avg_lpa FROM companies GROUP BY tier ORDER BY avg_lpa DESC;`,
    orderMatters: true,
  },
  {
    id: "students-without-apps",
    order: 3,
    difficulty: "MEDIUM",
    title: "Students With Zero Applications (Anti-Join)",
    conceptTag: "LEFT JOIN + IS NULL",
    prompt:
      "Find the `student_id`, `name`, and `branch` of every student who has NOT submitted any placement application yet, ordered by `student_id` ascending.",
    hint: "LEFT JOIN students to applications on student_id, then filter WHERE a.app_id IS NULL.",
    starterSql: `SELECT s.student_id, s.name, s.branch\nFROM students s\nLEFT JOIN applications a ON a.student_id = s.student_id\nWHERE a.app_id IS NULL\nORDER BY s.student_id;`,
    solutionSql: `SELECT s.student_id, s.name, s.branch FROM students s LEFT JOIN applications a ON a.student_id = s.student_id WHERE a.app_id IS NULL ORDER BY s.student_id;`,
    orderMatters: true,
  },
  {
    id: "branches-high-avg",
    order: 4,
    difficulty: "MEDIUM",
    title: "Branches With Average CGPA ≥ 8.3",
    conceptTag: "WHERE vs HAVING",
    prompt:
      "Return each `branch` and its `avg_cgpa` (rounded to 2 decimals) ONLY for branches whose average CGPA is at least `8.30`, ordered by `avg_cgpa` descending.",
    hint: "Filter grouped aggregates using HAVING AVG(cgpa) >= 8.30 — never WHERE.",
    starterSql: `SELECT branch, ROUND(AVG(cgpa), 2) AS avg_cgpa\nFROM students\nGROUP BY branch\nHAVING AVG(cgpa) >= 8.30\nORDER BY avg_cgpa DESC;`,
    solutionSql: `SELECT branch, ROUND(AVG(cgpa), 2) AS avg_cgpa FROM students GROUP BY branch HAVING AVG(cgpa) >= 8.30 ORDER BY avg_cgpa DESC;`,
    orderMatters: true,
  },
  {
    id: "second-highest-lpa",
    order: 5,
    difficulty: "MEDIUM",
    title: "2nd Highest Base Package (Classic Interview Trap)",
    conceptTag: "Subquery / DENSE_RANK",
    prompt:
      "Find the `name` and `base_lpa` of the company offering the **2nd highest distinct** `base_lpa` across the `companies` table.",
    hint: "Use a CTE with DENSE_RANK() OVER (ORDER BY base_lpa DESC) AS rnk and filter WHERE rnk = 2.",
    starterSql: `WITH ranked AS (\n  SELECT name, base_lpa,\n         DENSE_RANK() OVER (ORDER BY base_lpa DESC) AS rnk\n  FROM companies\n)\nSELECT name, base_lpa\nFROM ranked\nWHERE rnk = 2;`,
    solutionSql: `WITH ranked AS (SELECT name, base_lpa, DENSE_RANK() OVER (ORDER BY base_lpa DESC) AS rnk FROM companies) SELECT name, base_lpa FROM ranked WHERE rnk = 2;`,
  },
  {
    id: "highest-offer-per-student",
    order: 6,
    difficulty: "MEDIUM",
    title: "Highest Offer Package per Placed Student",
    conceptTag: "3-Table JOIN + MAX",
    prompt:
      "For every student who received at least one `OFFER`, return their `name`, total `offer_count`, and `best_lpa` (maximum `base_lpa` among their offers), ordered by `best_lpa` descending then `name` ascending.",
    hint: "JOIN students -> applications (WHERE status = 'OFFER') -> companies, then GROUP BY s.student_id, s.name.",
    starterSql: `SELECT s.name, COUNT(*) AS offer_count, MAX(c.base_lpa) AS best_lpa\nFROM students s\nJOIN applications a ON a.student_id = s.student_id\nJOIN companies c ON c.company_id = a.company_id\nWHERE a.status = 'OFFER'\nGROUP BY s.student_id, s.name\nORDER BY best_lpa DESC, s.name ASC;`,
    solutionSql: `SELECT s.name, COUNT(*) AS offer_count, MAX(c.base_lpa) AS best_lpa FROM students s JOIN applications a ON a.student_id = s.student_id JOIN companies c ON c.company_id = a.company_id WHERE a.status = 'OFFER' GROUP BY s.student_id, s.name ORDER BY best_lpa DESC, s.name ASC;`,
    orderMatters: true,
  },
  {
    id: "branch-top2-window",
    order: 7,
    difficulty: "HARD",
    title: "Top 2 Students per Branch (Window Partition)",
    conceptTag: "PARTITION BY Window Function",
    prompt:
      "Return `branch`, `name`, `cgpa`, and `branch_rank` for the top 2 students by CGPA inside each branch using `DENSE_RANK()`, ordered by `branch` ascending and `branch_rank` ascending.",
    hint: "Compute DENSE_RANK() OVER (PARTITION BY branch ORDER BY cgpa DESC) inside a CTE, then filter WHERE branch_rank <= 2.",
    starterSql: `WITH ranked AS (\n  SELECT branch, name, cgpa,\n         DENSE_RANK() OVER (PARTITION BY branch ORDER BY cgpa DESC) AS branch_rank\n  FROM students\n)\nSELECT branch, name, cgpa, branch_rank\nFROM ranked\nWHERE branch_rank <= 2\nORDER BY branch ASC, branch_rank ASC, name ASC;`,
    solutionSql: `WITH ranked AS (SELECT branch, name, cgpa, DENSE_RANK() OVER (PARTITION BY branch ORDER BY cgpa DESC) AS branch_rank FROM students) SELECT branch, name, cgpa, branch_rank FROM ranked WHERE branch_rank <= 2 ORDER BY branch ASC, branch_rank ASC, name ASC;`,
    orderMatters: true,
  },
  {
    id: "multi-offer-students",
    order: 8,
    difficulty: "HARD",
    title: "Students Holding Multiple Offers (≥ 2)",
    conceptTag: "JOIN + HAVING COUNT",
    prompt:
      "List the `name`, `branch`, and `offers` count for students who have received **2 or more** `OFFER` statuses, ordered by `offers` descending then `name` ascending.",
    hint: "Join students with applications WHERE status = 'OFFER', GROUP BY student_id, HAVING COUNT(*) >= 2.",
    starterSql: `SELECT s.name, s.branch, COUNT(*) AS offers\nFROM students s\nJOIN applications a ON a.student_id = s.student_id\nWHERE a.status = 'OFFER'\nGROUP BY s.student_id, s.name, s.branch\nHAVING COUNT(*) >= 2\nORDER BY offers DESC, s.name ASC;`,
    solutionSql: `SELECT s.name, s.branch, COUNT(*) AS offers FROM students s JOIN applications a ON a.student_id = s.student_id WHERE a.status = 'OFFER' GROUP BY s.student_id, s.name, s.branch HAVING COUNT(*) >= 2 ORDER BY offers DESC, s.name ASC;`,
    orderMatters: true,
  },
  {
    id: "subject-difficulty-analytics",
    order: 9,
    difficulty: "HARD",
    title: "Toughest Technical Interview Subjects",
    conceptTag: "Multi-Metric Aggregation",
    prompt:
      "For each interview `subject`, compute `rounds` (count), `avg_score` (rounded to 1 decimal), and `min_score` across all recorded interviews, ordered by `avg_score` ascending (toughest subject first).",
    hint: "GROUP BY subject on interviews table using COUNT(*), ROUND(AVG(score), 1), MIN(score).",
    starterSql: `SELECT subject, COUNT(*) AS rounds, ROUND(AVG(score), 1) AS avg_score, MIN(score) AS min_score\nFROM interviews\nGROUP BY subject\nORDER BY avg_score ASC;`,
    solutionSql: `SELECT subject, COUNT(*) AS rounds, ROUND(AVG(score), 1) AS avg_score, MIN(score) AS min_score FROM interviews GROUP BY subject ORDER BY avg_score ASC;`,
    orderMatters: true,
  },
  {
    id: "high-bar-companies",
    order: 10,
    difficulty: "HARD",
    title: "Companies Where Every Interview Round Scored ≥ 78",
    conceptTag: "Universal Quantifier (HAVING MIN)",
    prompt:
      "Find the `name` and `avg_round_score` (rounded to 1 decimal) of companies that have at least one interview record AND where EVERY recorded interview round scored at least `78`, ordered by `avg_round_score` descending.",
    hint: "JOIN companies -> applications -> interviews, GROUP BY company, and enforce HAVING MIN(i.score) >= 78.",
    starterSql: `SELECT c.name, ROUND(AVG(i.score), 1) AS avg_round_score\nFROM companies c\nJOIN applications a ON a.company_id = c.company_id\nJOIN interviews i ON i.app_id = a.app_id\nGROUP BY c.company_id, c.name\nHAVING MIN(i.score) >= 78\nORDER BY avg_round_score DESC;`,
    solutionSql: `SELECT c.name, ROUND(AVG(i.score), 1) AS avg_round_score FROM companies c JOIN applications a ON a.company_id = c.company_id JOIN interviews i ON i.app_id = a.app_id GROUP BY c.company_id, c.name HAVING MIN(i.score) >= 78 ORDER BY avg_round_score DESC;`,
    orderMatters: true,
  },
  {
    id: "fix-non-sargable-scan",
    order: 11,
    difficulty: "HARD",
    title: "Fix the Slow Query: SARGable Composite Index",
    conceptTag: "Query Optimization",
    requiresIndex: true,
    prompt:
      "The starter query returns the right CSE students with CGPA >= 8.5, but wrapping `branch` in `UPPER(branch)` makes the predicate non-SARGable and forces a Full Table Scan. Rewrite the WHERE clause so SQLite uses `idx_students_branch_cgpa(branch, cgpa DESC)` with zero full table scan.",
    hint: "Remove the function wrapper around the indexed column: filter `branch = 'CSE'` instead of `UPPER(branch) = 'CSE'`.",
    starterSql: `-- SLOW QUERY: wrapping an indexed column in UPPER() disables B-Tree lookup!\nSELECT name, cgpa\nFROM students\nWHERE UPPER(branch) = 'CSE' AND cgpa >= 8.5\nORDER BY cgpa DESC;`,
    solutionSql: `SELECT name, cgpa FROM students WHERE branch = 'CSE' AND cgpa >= 8.5 ORDER BY cgpa DESC;`,
    orderMatters: true,
  },
  {
    id: "fix-offer-lookup-scan",
    order: 12,
    difficulty: "HARD",
    title: "Fix the Slow Query: Offer Lookup Index Scan",
    conceptTag: "Index Tuning",
    requiresIndex: true,
    prompt:
      "This query fetches all OFFERs for `student_id = 1` with company `name`, `role`, and `base_lpa`, but expressions on indexed columns (`a.student_id + 0`, `a.status || ''`) defeat `idx_apps_student_status`. Refactor it into a SARGable predicate so EXPLAIN QUERY PLAN uses the composite B-Tree index with zero full scan.",
    hint: "Compare bare indexed columns directly: `WHERE a.student_id = 1 AND a.status = 'OFFER'`.",
    starterSql: `-- SLOW QUERY: expressions on indexed columns force a Full Table Scan on applications!\nSELECT a.app_id, c.name, a.role, c.base_lpa\nFROM applications a\nJOIN companies c ON c.company_id = a.company_id\nWHERE a.student_id + 0 = 1 AND a.status || '' = 'OFFER'\nORDER BY c.base_lpa DESC;`,
    solutionSql: `SELECT a.app_id, c.name, a.role, c.base_lpa FROM applications a JOIN companies c ON c.company_id = a.company_id WHERE a.student_id = 1 AND a.status = 'OFFER' ORDER BY c.base_lpa DESC;`,
    orderMatters: true,
  },
];
