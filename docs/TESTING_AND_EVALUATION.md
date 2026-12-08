# Testing Strategy, Cost Analysis & Empirical Evaluation Methodology

---

## 1. Automated Verification Matrix

Run unit & DB integration tests via `npm test` (Vitest) and live HTTP/RBAC end-to-end tests via `npm run test:e2e`.

| Test Suite | File | Scope Verified |
| :--- | :--- | :--- |
| **Deterministic Scoring & Stats** | `src/lib/scoring.test.ts` | Weighted formula `(score ÷ 5 × weight)`, clamping `0..5`, grounded evidence verification, MAE, Pearson *r*, Quadratic Weighted Cohen's Kappa |
| **Auth & Session Security** | `src/lib/auth.test.ts` | `bcryptjs` password hashing/verification, JWT signing, tamper rejection |
| **Time & Rate Limiting** | `src/lib/time-and-ratelimit.test.ts` | IST `00:00` (`UTC+5:30`) daily boundary calculation, sliding-window login throttle, session-summary rounding consistency |
| **LLM Evaluator & Guardrails** | `src/lib/llm.test.ts` | Follow-up punctuation & generation, strong technical answer scoring (`≥ 75`), **gibberish rejection (`≤ 15`)**, **prompt-injection rejection (`≤ 10`)** |
| **DB Integrity Integration** | `src/lib/integration.test.ts` | 7 subjects (incl. System Design LLD), 42 topics, 110 curated & incident Q&As with key points, score consistency across persisted sessions, 3 seeded roles |
| **SQL Studio, PDF Parser & NLP Engines** | `src/lib/path-a-plus.test.ts` | TF-IDF cosine & concept coverage, filler/WPM transcript annotation, binary FlateDecode `.pdf` extraction, all 12 SQL Lab challenges + SARGable index-scan enforcement (#11–#12), DDL/DML blocking, graceful live-to-hybrid LLM degradation |
| **Live HTTP, Workflow & RBAC E2E Suite** | `scripts/e2e-smoke.mjs` | **65 end-to-end assertions**: `/api/health`, auth/registration/password rotation, all candidate routes, SQL Lab execution & DB persistence (`SqlChallengeProgress`), PDF Resume Parser, Practice rubric & mastery flags, Single & Mixed Multi-Subject Mock lifecycles, strict 3-role RBAC (`STUDENT`/`RATER`/`ADMIN`), `423 Locked` export gate, Admin Question CRUD & LLM self-test |

---

## 2. LLM Cost & Scalability Analysis (For Project Report)

A complete 5-question technical mock interview makes **9 LLM calls** (4 follow-up generations + 5 rubric evaluations), totaling roughly **2,400 input tokens** and **1,100 output tokens**.

| Provider / Model | Input Rate (per 1M) | Output Rate (per 1M) | Est. Cost / 5-Q Mock | Est. Cost for 100 Students × 5 Mocks (500 Mocks) |
| :--- | :--- | :--- | :--- | :--- |
| **DeepSeek V3 (`deepseek-chat`)** | \$0.27 | \$1.10 | **\$0.0019 (~₹0.16)** | **\$0.93 (~₹79)** |
| **OpenAI GPT-4o** | \$2.50 | \$10.00 | \$0.0170 (~₹1.45) | \$8.50 (~₹723) |

> **Key Architectural Takeaway**: By decoupling evaluation behind an OpenAI-compatible adapter (`src/lib/llm.ts`), **DeepSeek V3 reduces operating cost by ~89%** compared to GPT-4o, making free deployment viable for an entire college placement batch under ₹100.

---

## 3. Empirical Inter-Rater Reliability Study Methodology

To empirically validate whether AI rubric scoring aligns with human faculty/senior judgment:

1. **Data Collection**: Clear seeded demo data via **Admin → Study → Study Pool Manager → Clear demo study data**, collect ≥30 real student answers across DBMS, OS, CN, OOPs, DSA, and Frontend, then click **Sample up to 30 real answers**.
2. **Double-Blind Protocol**: Two human raters (**Rater A** and **Rater B**) independently score all 30 anonymized answers (`0–5` on Correctness, Depth, Relevance, Clarity) via `/admin/study/rate`. Neither rater sees student identities, AI scores, or the other rater's scores until all 30 are locked.
3. **Evaluation Metrics (Computed Automatically on `/admin/study`)**:
   - **Quadratic Weighted Cohen's Kappa ($\kappa_w$)** — Measures ordinal agreement (`0..5`) between Rater A and Rater B, penalizing larger disagreements quadratically:
     $$\kappa_w = 1 - \frac{\sum_{i,j} w_{ij} O_{ij}}{\sum_{i,j} w_{ij} E_{ij}}, \quad w_{ij} = \frac{(i - j)^2}{5^2}$$
     - Interpretation (Landis & Koch): `0.41–0.60` Moderate, `0.61–0.80` Substantial, `> 0.80` Almost Perfect.
   - **Pearson Correlation ($r$)** — Measures linear correlation between AI scores and the mean human score across all 30 answers.
   - **Mean Absolute Error (MAE)** — Measures average point deviation (on `0–5` axes and `0–100` total scale).
4. **Export**: Once unlocked, click **Export CSV** (`/api/admin/study-export`) to plot scatter charts and Bland–Altman plots directly in Python/Excel for your 7th-semester report.
