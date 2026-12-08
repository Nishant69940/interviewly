# Interviewly — 15-Slide Viva PPT Outline & 5-Minute Live Demo Playbook

**Course**: B.Tech CSE 7th Semester Major Project (200 Marks · 6 Credits)  
**Target Presentation Duration**: 10–12 minutes (7 min slides + 5 min live demo) + Q&A

---

## Part 1: 15-Slide Presentation Blueprint

### Slide 1 — Title Slide
- **Title**: *Interviewly: AI-Assisted Technical Mock Interview & Empirical Evaluation Platform*
- **Subtitle**: 7th Semester B.Tech CSE Major Project (6 Credits · 200 Marks)
- **Metadata**: Student Name(s), Roll No., Guide Name, Department of CSE, College Logo
- **Visual**: Clean screenshot of the Landing Hero (`http://localhost:3000`)

### Slide 2 — Problem Statement & Motivation
- Placement rounds heavily test oral CS fundamentals (**DBMS, OS, CN, OOPs, DSA Conceptual, Frontend**).
- Students freeze on unscripted follow-ups and struggle to explain trade-offs aloud.
- Existing tools are passive (PDFs/videos), costly, black-box, or rely on pseudoscientific webcam emotion detectors.

### Slide 3 — Literature Survey & Gap Analysis
- Summarize 3 key papers: *LLM-as-a-Judge* (Zheng et al., NeurIPS 2023), *ASAG* (Burrows et al.), *Weighted Kappa* (Cohen 1968; Landis & Koch 1977).
- Insert the **Comparative Matrix** (Pramp vs. LeetCode vs. HireVue vs. Raw ChatGPT vs. **Interviewly**).

### Slide 4 — Project Objectives & Ethical Scope
- 4 clear objectives: Structured 6-subject curriculum, Adaptive Voice/Text Mock Engine, Deterministic Evidence-Grounded Scoring, Empirical Double-Blind Validation.
- **Deliberate Ethical Exclusions**: No webcam emotion detection, no leaderboards, explicit disclaimer (*"Practice feedback, not a hiring prediction"*).

### Slide 5 — System Architecture
- **Visual**: Embed Architecture Diagram from `docs/DIAGRAMS.md`.
- Highlight stack: Next.js 15 App Router, TypeScript, Tailwind CSS v4, Prisma ORM (SQLite/PostgreSQL), Web Speech API, OpenAI-compatible DeepSeek V3 adapter.

### Slide 6 — Database Design (ER Diagram)
- **Visual**: Embed 9-model ER Diagram (`User`, `Subject`, `Topic`, `TopicProgress`, `Question`, `MockSession`, `SessionTurn`, `AnswerScore`, `BlindRating`).
- Highlight normalization, `@@unique` constraints, and telemetry fields (`promptTokens`, `completionTokens`, `totalLatencyMs`).

### Slide 7 — Curriculum & Candidate Learning Flow
- **Visual**: Screenshots of `/dashboard`, `/prepare/dbms`, and `/practice`.
- **7 Interview Tracks (6 CS + System Design LLD) · 42 Enriched Topics · 110 Curated & Incident Q&As · 12 SQL & Index Labs** (expandable via Bulk CSV Import).
- Untimed "think-first" scratchpad prevents passive solution reading.

### Slide 8 — Live Adaptive Interview Engine & Resilience States
- **Visual**: Screenshot of `/mock` Setup + `/mock/[id]/live` + State Machine Diagram (`docs/DIAGRAMS.md`).
- Server-authoritative `endsAt` timer + IST `00:00` daily limit (`5 mocks/day`).
- 8 resilient UX states: Voice dictation, Mic blocked fallback, Unsupported browser fallback, `localStorage` offline draft recovery, Resume after refresh, Time over, End early confirmation.

### Slide 9 — Deterministic Evidence-Grounded Scoring Engine
- Formula displayed prominently:
  $$\text{Score} = \text{round}\left(\frac{C}{5}\times 40 + \frac{D}{5}\times 25 + \frac{R}{5}\times 20 + \frac{Cl}{5}\times 15\right)$$
- Why server-side math matters: LLMs make arithmetic errors; server enforces exact rounding and `verifyQuotedEvidence()` substring verification against the student's actual transcript.
- **Visual**: Screenshot of `/reports/[id]`.

### Slide 10 — Security, RBAC & Guardrails
- `HttpOnly` + `SameSite=Lax` JWT cookies (`jose`), `bcryptjs` hashing, sliding-window login throttle (`10/15m`).
- Strict 3-Role RBAC (`STUDENT`, `RATER`, `ADMIN`) enforced at Edge Middleware + every API handler.
- Anti-prompt-injection & anti-gibberish guardrails (tested automatically in `llm.test.ts`).

### Slide 11 — Automated Testing & Verification Matrix
- **24/24 Vitest unit & integration tests** passing (`scoring.test.ts`, `auth.test.ts`, `time-and-ratelimit.test.ts`, `llm.test.ts`, `integration.test.ts`, `path-a-plus.test.ts`).
- **65/65 Live HTTP, Workflow, SQL Lab & RBAC E2E assertions** passing (`scripts/e2e-smoke.mjs`).
- Zero TypeScript/ESLint errors across all **36 Next.js routes**.

### Slide 12 — Double-Blind Inter-Rater Validation Study
- **Visual**: Screenshot of `/admin/study/rate` and `/admin/study`.
- Protocol: 30 real anonymized answers rated independently by Rater A & Rater B; lock gate (`423 Locked` on CSV export until both finish).
- Metrics computed automatically: **Quadratic Weighted Cohen's Kappa ($\kappa_w$)**, **Pearson $r$**, **MAE**.

### Slide 13 — Empirical Results & Cost Analysis
- Insert your **Table 6.1 & 6.2** real study numbers (Human vs. Human $\kappa_w$, AI vs. Human $r$ & MAE) + scatter plot from exported CSV.
- **Cost Advantage**: DeepSeek V3 = **₹0.16/mock** (~89% cheaper than GPT-4o at ₹1.45/mock); 500 campus mocks cost **< ₹80**.

### Slide 14 — Challenges Solved & Lessons Learned
- Preventing LLM hallucinated quotes → substring verification.
- Preventing score rounding drift between DB and UI → single-source `computeSessionSummary()`.
- Designing calm, Print Editorial typography (**Newsreader** display serif + **Instrument Sans** UI prose + **JetBrains Mono** SQL/code/telemetry) on archival cotton paper.
- Sandboxed in-memory SQLite (`node:sqlite`) studio with live `EXPLAIN QUERY PLAN` SARGable index checks and dependency-free binary `.pdf` resume parsing.

### Slide 15 — Conclusion, Future Scope & Q&A
- Recap live deliverables + Future scope (Whisper ASR for Indian accents, SM-2 spaced repetition, multi-LLM judge benchmarks).
- *"Thank you — ready for live demonstration and questions."*

---

## Part 2: 5-Minute Live Viva Demo Playbook

### Before Walking Into the Viva Room (2 Minutes)
1. Reset to a clean demo state if needed:
   ```bash
   npx prisma db push --force-reset && npm run db:seed
   npm run build && npm run start -- --port 3000
   ```
2. Open Chrome (for Web Speech voice demo) and verify `http://localhost:3000/api/health` returns `status: "ok"`.
3. Keep `docs/sample-import-questions.csv` open in a text editor for the 10-second Bulk CSV demo.
4. *(Backup)* Have a 3-minute screen recording ready in case lab Wi-Fi or mic hardware fails.

### Step-by-Step Live Flow (5 Minutes)
1. **Landing & Login (30s)**: Show `http://localhost:3000` → click **Log in** → sign in as **Student** (`aarav.sharma@college.edu.in` / `password123`).
2. **Dashboard & Prepare (45s)**: Highlight Today's Plan, recent DBMS `79/100` score, click **Prepare → DBMS** to show the 6 enriched topics, summary, worked example, and common mistake.
3. **Timed Mock Interview (90s)**: Go to **Mock interviews** → run Microphone Test → point out upfront disclosures → click **Start interview →** → answer Turn 1 (speak or type) → show adaptive Turn 2 follow-up → click **End interview** to show the confirmation modal & score generation.
4. **Evidence-Grounded Report & Progress (45s)**: Show the `0–100` deterministic breakdown, verbatim `QUOTED EVIDENCE`, `WHAT TO ADD`, `TRY SAYING`, Print/PDF button, and `/progress` score trend chart.
5. **Admin, Live AI Self-Test & Blind Study (90s)**:
   - Log out → log in as **Admin** (`meera.iyer@college.edu.in` / `password123`).
   - Show `/admin/questions` → click **Bulk CSV import** → import a row live.
   - Go to `/admin/study` → click **Run live evaluator self-test** (proves AI provider health & latency live!) → show **System Telemetry (₹/mock)** → click **Open Blind Rating** to demonstrate that student names, AI scores, and peer scores are strictly hidden.
   - Mention Rater B (`v.deshmukh@college.edu.in`) is blocked by Edge Middleware from seeing `/admin/users`.
