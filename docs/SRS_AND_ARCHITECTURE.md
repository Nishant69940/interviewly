# Interviewly — Software Requirements Specification & System Architecture

**Project Title**: Interviewly — AI-Assisted Technical Mock Interview & Empirical Evaluation Platform  
**Course**: B.Tech CSE 7th Semester Major Project (200 Marks · 6 Credits)

---

## 1. Problem Statement & Motivation

Indian engineering students preparing for campus placements rely mostly on static DSA sheets or passive YouTube videos. When placed in a real technical interview covering core CS fundamentals (**DBMS, Operating Systems, Computer Networks, OOPs, DSA Conceptual, Frontend**), students frequently struggle to articulate trade-offs aloud, handle follow-up probes, or diagnose *why* an explanation fell short. Existing commercial mock platforms are expensive, opaque in scoring, or add distracting gimmicks (video emotion detectors) with no empirical validation.

**Interviewly** solves this with:
1. A calm, distraction-free voice + text mock interview environment across 7 core CS & System Design (LLD) tracks.
2. Adaptive multi-turn follow-up probing (up to 5 questions) grounded in the student's previous answer and optional resume context.
3. Deterministic, evidence-grounded weighted rubric scoring (`Correctness 40 · Depth 25 · Relevance 20 · Clarity 15`).
4. A built-in **Double-Blind Inter-Rater Reliability Study** enabling empirical measurement of AI scoring alignment against two human faculty/senior raters.

---

## 2. User Roles & Access Control (RBAC)

| Role | Permitted Routes | Blocked Routes (Enforced by `middleware.ts` & API Guards) |
| :--- | :--- | :--- |
| **Public** | `/`, `/login`, `/register`, `/api/health` | All `/dashboard`, `/prepare`, `/practice`, `/mock`, `/reports`, `/progress`, `/profile`, `/admin/*` |
| **STUDENT** | Candidate suite (`/dashboard`, `/prepare`, `/practice`, `/mock`, `/reports/[id]`, `/progress`, `/profile`) | All `/admin/*` pages (redirected) and `/api/admin/*` endpoints (`403 Forbidden`) |
| **RATER** | `/admin/study/rate` (Blind Rating), `/admin/study` (Study Results) | `/admin/questions`, `/admin/users` (cannot view student emails or edit questions; `403` on question/pool mutations) |
| **ADMIN** | Full Admin suite (`/admin/questions`, `/admin/users`, `/admin/study`, `/admin/study/rate`) + Student view | — |

---

## 3. Functional & Non-Functional Requirements

### Functional Requirements
- **FR1 — Auth & Profile**: Registration with Zod validation, `bcryptjs` password hashing, `HttpOnly` JWT cookies (`jose`), login rate limiting (`10 attempts / 15 min`), editable resume summary.
- **FR2 — Structured Revision & Practice**: Searchable 7-track Prepare hub (42 topics incl. System Design LLD with summary, worked example, code trace, common mistake, read tracking) and untimed Practice mode (110 curated & production incident Q&As with think-first scratchpad before revealing model answer).
- **FR3 — Timed Adaptive Mock Interview**: Configurable subject, target role, difficulty (`EASY`/`MEDIUM`/`HARD`), duration (`10`/`15`/`20` min), microphone level test, upfront privacy/timer disclosures, IST daily limit (5 mocks/day), server-authoritative `endsAt` countdown, Web Speech voice + editable transcript, `Hear again`, and 8 resilient states (listening, mic blocked, speech unsupported, evaluating, connection lost, resume after refresh, time over, end confirmation).
- **FR4 — Deterministic Evidence-Grounded Report**: Server-side formula `round((C/5)*40 + (D/5)*25 + (R/5)*20 + (Cl/5)*15)`, substring verification of `quotedEvidence`, per-question tabs, `Retry scoring` for failed turns, Print/PDF stylesheet.
- **FR5 — Blind Inter-Rater Study**: Admin study-pool promotion of anonymized real answers, strict hiding of AI and peer-rater scores during rating, lock gate until both raters finish, automatic computation of Quadratic Weighted Kappa, Pearson *r*, MAE, and CSV export.

### Non-Functional Requirements
- **Security**: HttpOnly + SameSite=Lax cookies, server-side RBAC on every API handler, anti-prompt-injection instructions in LLM system prompts, login brute-force throttling.
- **Reliability**: Local draft persistence (`localStorage`) during network drops; automatic server-side expiry of abandoned sessions (`expireStaleSessions`); `20s` LLM request timeout with per-turn `Retry scoring`.
- **Portability & Cost**: Provider-agnostic OpenAI-compatible adapter (`DeepSeek V3` default, swappable via env vars) + SQLite local / PostgreSQL production via Prisma ORM.

---

## 4. Live Interview & Scoring Sequence Diagram

```mermaid
sequenceDiagram
    actor Student
    participant UI as LiveInterviewRoom (Browser)
    participant API as Next.js Route Handlers
    participant LLM as DeepSeek / Mock Adapter
    participant DB as Prisma (SQLite / Postgres)

    Student->>UI: Click "Start interview" (Mock Setup)
    UI->>API: POST /api/mocks (subject, role, duration)
    API->>DB: expireStaleSessions + check IST daily limit (< 5)
    API->>DB: Create MockSession (endsAt = now + duration) + Turn 1
    API-->>UI: Return sessionId → redirect /mock/[id]/live

    loop Up to 5 Turns (until Turn 5 or endsAt reached)
        Student->>UI: Speak (Web Speech API) or Type & Edit Transcript
        UI->>API: POST /api/mocks/[id]/answer
        API->>DB: Save answerText immediately
        API->>LLM: evaluateAnswer(question, keyPoints, answer)
        LLM-->>API: JSON { 0..5 axes, quotedEvidence, feedback, tokens }
        API->>API: Compute weightedTotal + verifyQuotedEvidence()
        API->>DB: Save AnswerScore (status: SCORED or FAILED)
        alt Turn < 5 and time remaining
            API->>LLM: generateFollowUpQuestion(prevAnswer, resume)
            LLM-->>API: Next contextual question
            API->>DB: Create Turn N+1
            API-->>UI: Return nextTurn
        else Turn == 5 or time expired
            API->>DB: computeSessionSummary() → finalize MockSession
            API-->>UI: { completed: true } → redirect /reports/[id]
        end
    end
```

---

## 5. REST API Contract Summary

| Endpoint | Method | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | DB connectivity, subject/question counts, active LLM mode |
| `/api/auth/register` | `POST` | Public | Register new student account + set HttpOnly JWT cookie |
| `/api/auth/login` | `POST` | Public | Rate-limited login + set HttpOnly JWT cookie |
| `/api/auth/logout` | `POST` | Auth | Clear session cookie |
| `/api/profile` | `GET`/`PATCH` | Auth | Read/update display name & saved resume summary |
| `/api/profile/password` | `PATCH` | Auth | Verify current bcrypt password and update password securely |
| `/api/practice/evaluate` | `POST` | Auth | Instant 4-axis AI rubric evaluation + quote verification for untimed practice |
| `/api/practice/progress` | `POST` | Auth | Persist question `mastered` and `bookmarked` state per user |
| `/api/sql-lab/execute` | `POST` | Auth | Execute read-only SQL in ephemeral `:memory:` SQLite + live `EXPLAIN QUERY PLAN` & challenge grader |
| `/api/resume/parse` | `POST` | Auth | Extract text from `.pdf`/`.txt` resume, detect tech stack, and generate tailored grilling probes |
| `/api/topics/progress` | `POST` | Auth | Toggle topic read status for current user |
| `/api/mocks` | `POST` | Auth | Enforce 5/day IST limit, create session + Turn 1 |
| `/api/mocks/[id]/answer` | `POST` | Owner | Save & score turn, generate adaptive follow-up or finalize |
| `/api/mocks/[id]/end` | `POST` | Owner | Handle early exit / timeout, clean empty turns, compute total |
| `/api/mocks/[id]/retry-score` | `POST` | Owner | Re-evaluate any `PENDING`/`FAILED` turn idempotently |
| `/api/admin/questions` | `POST`/`PATCH`/`DELETE` | `ADMIN` | Create, edit, or delete curated questions |
| `/api/admin/questions/import` | `POST` | `ADMIN` | Bulk CSV question import with per-row validation |
| `/api/admin/blind-rating` | `POST` | `RATER`/`ADMIN` | Lock 0–5 blind ratings (never leaks AI or other rater scores) |
| `/api/admin/study-pool` | `POST` | `ADMIN` | Clear demo study data or sample up to 30 real student answers |
| `/api/admin/study-export` | `GET` | `RATER`/`ADMIN` | Export study CSV (returns `423 Locked` until both raters finish) |
| `/api/admin/llm-test` | `POST` | `ADMIN` | Live evaluator provider self-test (verifies mode, DeepSeek API latency & quote verifier) |
