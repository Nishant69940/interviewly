# Interviewly — AI Technical Mock Interview & SQL Studio

A calm, print-editorial technical mock interview platform built for Indian B.Tech CSE engineering students preparing for core campus placement rounds across **7 tracks**: **DBMS**, **Operating Systems**, **Computer Networks**, **Object-Oriented Programming**, **DSA (Conceptual)**, **Frontend Engineering**, and **System Design (LLD)**.

---

## Core Features Built

| Module | What's Inside |
| :--- | :--- |
| **42 Deep CS & LLD Study Guides** (`/prepare`) | 6 architectural guides per subject (including **System Design LLD** machine-coding & concurrency guides) with under-the-hood mechanics, comparison matrices, code/SQL traces, worked examples, common traps, follow-ups, and persistent completion tracking. |
| **7 Printable Cheat Sheets** (`/prepare/cheatsheets`) | Night-before revision tables (ACID isolation matrix, Big-O tables, HTTP status codes, Coffman conditions, SOLID map, LLD concurrency/pattern matrix, rapid-fire traps) with print/PDF styling. |
| **110-Question Practice & Incident Workbench** (`/practice`) | Untimed Q&A drills + **22 Production Incident & Debugging Scenarios** (`Incidents` 1-click filter) with progressive hints, search + recessed Difficulty/Status pill filters, DB-persisted `Mastered` & `Bookmarked` flags, and 1-click AI rubric grading. |
| **SQL & B-Tree Query-Plan Studio** (`/sql-lab`) | Ephemeral, strictly read-only in-memory SQLite engine (`node:sqlite`) with a 4-table campus placement schema, live token syntax highlighting, real-time `EXPLAIN QUERY PLAN` analysis, **12 graded SQL challenges** (including 2 *"Fix the Slow Query"* SARGable index-optimization labs), and DB-persisted `SqlChallengeProgress`. |
| **Timed AI Mock Room & PDF Resume Grill** (`/mock`) | **3 round formats** (*Single-Subject Deep Dive*, *Mixed Multi-Subject Placement Round*, *Grill My Resume*), 3 one-click campus role presets, binary `.pdf`/`.txt` resume extractor & tech-stack detector, Web Speech API dictation + live 16-bar audio waveform, server-authoritative countdown timer, real-time WPM/filler/domain-term telemetry, and subject-aware probing follow-ups. |
| **Calibrated Debrief & Printable Progress** (`/reports/[id]`, `/progress`) | Deterministic server-computed 4-axis rubric (`0.40C + 0.25D + 0.20R + 0.15Cl`), **Evaluator Provenance Pill** (`DeepSeek V3 · 1.2s` vs `Hybrid NLP`), substring-verified verbatim quotes, inline annotated transcripts, SVG radial scorecard, SVG spline trend chart, **7-axis mastery radar**, and **Print / Export PDF** summary. |
| **Global `⌘K` Command Palette** | Instant keyboard jump (`⌘K` / `Ctrl+K`) across all 42 topics, 12 SQL challenges, 7 cheat sheets, and quick actions. |
| **Double-Blind Inter-Rater Research Workbench** (`/admin/study`) | Strict 3-role RBAC (`STUDENT`, `RATER`, `ADMIN`), blind rating queue (`/admin/study/rate`), HTTP `423 Locked` export gate until both raters finish, Quadratic Weighted Cohen's κ, Pearson *r*, MAE, 6×6 Confusion Matrix, AI-vs-Human Scatter Plot, Disagreement Inspector, and Examiner Demo Preview (`?demoPreview=1`). |
| **Crash-Proof Hybrid NLP Fallback** | Live OpenAI-compatible evaluator (DeepSeek V3 / Gemini / Groq) wrapped with automatic degradation to a local TF-IDF cosine + concept-coverage NLP engine so live demos never crash on network or API timeouts. |

---

## Quick Start (Local)

**Requirement:** Node.js **22.5+** (required for built-in `node:sqlite` used by the SQL Studio).

```bash
cp .env.example .env
npm install
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (health check: `/api/health`).

## Seeded Demo Accounts (Password: `password123`)

| Role | Email | Pre-Seeded State |
| :--- | :--- | :--- |
| **Student** | `aarav.sharma@college.edu.in` | 5 sample mock reports (trend 58 → 79), 2 topics read, 2/12 SQL labs solved, resume context ready |
| **Admin / Rater A** | `meera.iyer@college.edu.in` | Full Admin CRUD, Study Pool Manager, LLM Self-Test, 30/30 demo blind ratings locked |
| **Rater B** | `v.deshmukh@college.edu.in` | Strictly isolated to Blind Rating & Study Results (22/30 demo ratings locked so 423 lock gate is active) |

---

## Connecting a Live LLM (Optional)

By default `.env` uses `LLM_MODE="mock"` (free offline Hybrid TF-IDF/concept-coverage scoring). To enable live LLM scoring, update `.env`:

```env
LLM_MODE="live"
LLM_BASE_URL="https://api.deepseek.com/v1"
LLM_MODEL="deepseek-chat"
LLM_API_KEY="sk-your-api-key"
```

Verify connectivity in 1 click via **Admin → Study → Run live evaluator self-test** (`POST /api/admin/llm-test`). Any live API error automatically degrades cleanly to the Hybrid NLP engine.

---

## Automated Tests & Production Build

```bash
npm test          # 24 Vitest unit & integration tests across 6 suites
npm run build     # Strict TypeScript, lint & Next.js production build (36 routes)
npm run start     # Start production server on http://localhost:3000
npm run test:e2e  # 65-assertion end-to-end HTTP, workflow, SQL Lab & RBAC test suite
```

---

## Documentation & Academic Submission Pack (`docs/`)

- [Project Report Draft (Chapters 1–7 + IEEE Refs)](docs/PROJECT_REPORT_DRAFT.md)
- [System Architecture, ER, DFD, Use-Case & State Diagrams](docs/DIAGRAMS.md)
- [SRS & System Architecture](docs/SRS_AND_ARCHITECTURE.md)
- [Testing, Cost Analysis & Empirical Evaluation](docs/TESTING_AND_EVALUATION.md)
- [Human Rater Rubric & Calibration Guide](docs/RATER_RUBRIC_GUIDE.md)
- [Viva PPT Outline & 5-Min Live Demo Script](docs/VIVA_PPT_OUTLINE.md)
- [20 Viva Q&A Defense Guide](docs/VIVA_QA_GUIDE.md)
- [Bulk CSV Sample Import (18 Extra Q&As)](docs/sample-import-questions.csv)
- [GitHub & Live Deployment Guide](DEPLOYMENT.md)
