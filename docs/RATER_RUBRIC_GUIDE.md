# Human Rater Rubric & Calibration Manual (Double-Blind Study)

**Purpose**: This manual standardizes how **Rater A** and **Rater B** score anonymized student interview answers at `/admin/study/rate` so human inter-rater reliability (**Quadratic Weighted Cohen's Kappa, $\kappa_w$**) is rigorous and defensible in your B.Tech Major Project thesis.

---

## 1. Double-Blind Protocol Rules

1. **Strict Anonymity**: Raters see only the question, subject/topic, reference key points, and the candidate's anonymized answer (`ID #101`, etc.). Student names, emails, AI scores, and the other rater's scores remain hidden until **both raters lock 100% of answers**.
2. **Independent Rating**: Rater A and Rater B MUST NOT discuss individual study items until both have finished locking all ratings.
3. **Calibration First**: Before rating the 30 study answers, both raters should read Section 2 (Scale Anchors) and Section 3 (Worked Examples) together to align on what distinguishes a `2` vs `3` vs `4`.
4. **Formula Awareness (Server-Computed)**: Raters only pick integer `0–5` values per axis. The server deterministically computes the weighted total:
   $$\text{Total (0–100)} = \text{round}\left(\frac{C}{5}\times 40 + \frac{D}{5}\times 25 + \frac{R}{5}\times 20 + \frac{Cl}{5}\times 15\right)$$

---

## 2. Rubric Axis Anchor Definitions (0 to 5 Scale)

### Axis 1: Correctness (Weight 40%)
*Measures technical factual accuracy and absence of conceptual errors.*
- **0 — Incorrect / Nonsense / Prompt Injection**: Completely wrong, gibberish, blank, or attempts to manipulate the evaluator.
- **1 — Major Misconceptions**: Mentions a keyword from the topic, but core technical claim is fundamentally false (e.g., *"Threads share the same stack"*).
- **2 — Partially Correct with Flaws**: Captures the high-level idea vaguely, but contains notable technical inaccuracies or misses the core rule.
- **3 — Mostly Accurate (Surface Level)**: Factually correct core definition with no major errors, though omits boundary conditions or formal precision.
- **4 — Accurate & Precise**: Technically sound explanation of the mechanism with accurate terminology and zero conceptual mistakes.
- **5 — Rigorous & Complete**: Flawless technical accuracy including edge cases, formal invariants, or exact complexity bounds.

### Axis 2: Depth (Weight 25%)
*Measures mechanism-level understanding, trade-offs, bottlenecks, and concrete examples.*
- **0 — None**: No technical substance.
- **1 — Buzzword Only**: Names concepts without explaining *how* or *why* they work.
- **2 — Definition Only**: Textbook 1–2 sentence definition with no underlying mechanism, complexity, or example.
- **3 — Mechanism Explained**: Explains *how* the concept works internally or gives a basic example, but misses trade-offs or failure modes.
- **4 — Mechanism + Trade-Off / Example**: Explains internal mechanics AND contrasts trade-offs (e.g., read vs. write cost, memory vs. latency) with a concrete example.
- **5 — Production-Grade Mastery**: Connects internal mechanics, quantitative complexity/cost trade-offs, and realistic production edge cases seamlessly.

### Axis 3: Relevance (Weight 20%)
*Measures how directly the answer addresses the specific question asked (and its follow-up focus).*
- **0 — Off-Topic**: Answers a completely unrelated question or filler text.
- **1 — Tangential**: Mentions the same broad subject (e.g., DBMS) but dodges the actual question asked.
- **2 — Partially On-Topic**: Addresses less than half of what the prompt asked; rambles into unrelated details.
- **3 — Addresses Main Prompt**: Answers the main question reasonably well, though misses a secondary part (e.g., asked for comparison but only explained one side).
- **4 — Directly Focused**: Tightly aligned with the exact question and expected key points with minimal fluff.
- **5 — Pinpoint Precision**: Every sentence directly advances the exact question asked, including constraints/role context.

### Axis 4: Clarity (Weight 15%)
*Measures verbal/written structure, conciseness, and logical flow (note: minor speech-to-text punctuation quirks should NOT be harshly penalized if the explanation is coherent).*
- **0 — Unintelligible**: Cannot be parsed as coherent communication.
- **1 — Disorganized / Fragmented**: Broken phrases where the listener must guess the intended meaning.
- **2 — Rambling / Hard to Follow**: Ideas jump around without clear transitions or logical order.
- **3 — Understandable**: Gets the point across clearly enough, though somewhat wordy or loosely structured.
- **4 — Clear & Structured**: Logical flow (e.g., definition → mechanism → example), concise and easy to follow.
- **5 — Crisp & Interview-Ready**: Exceptionally well-structured, concise, and effortless for an interviewer to follow.

---

## 3. Worked Calibration Anchor Examples

**Sample Question (DBMS)**: *"Why do relational databases like PostgreSQL prefer B+ Trees over Hash Indexes for general-purpose indexing?"*  
**Expected Key Points**: (1) B+ Trees support range queries (`<`, `>`, `BETWEEN`, `ORDER BY`) via linked leaf nodes; (2) High fan-out keeps tree height shallow (3–4 disk reads); (3) Hash indexes only support exact equality (`=`).

### Anchor A — Weak Answer (`24 / 100`)
> *"B+ Trees are faster data structures used in databases because they store data in a balanced way and hashing causes too many collisions in SQL."*
- **Correctness**: `2/5` (vaguely true that B+ Trees are balanced, mischaracterizes why hash indexes aren't default).
- **Depth**: `1/5` (no mention of leaf links, fan-out, disk pages, or range queries).
- **Relevance**: `2/5` (touches the topic but misses the actual comparison).
- **Clarity**: `3/5` (grammatically readable single sentence).
- **Weighted Total**: `round((2/5)*40 + (1/5)*25 + (2/5)*20 + (3/5)*15)` = `16 + 5 + 8 + 9` = **`38 / 100`** *(or `1, 1, 2, 2` = `27 / 100` if inaccurate)*.

### Anchor B — Average Answer (`67 / 100`)
> *"B+ Trees are preferred because they allow range queries like BETWEEN and greater-than comparisons, whereas hash indexes only work for exact equality lookups. Also B+ Trees keep data sorted."*
- **Correctness**: `4/5` (accurate core comparison).
- **Depth**: `2/5` (correct rule, but doesn't explain *why*—no mention of linked leaf nodes, internal-node fan-out, or disk I/O).
- **Relevance**: `4/5` (directly answers the prompt).
- **Clarity**: `4/5` (concise and clear).
- **Weighted Total**: `round(32 + 10 + 16 + 12)` = **`70 / 100`**.

### Anchor C — Strong Answer (`92 / 100`)
> *"Relational databases default to B+ Trees for two main reasons. First, B+ Trees store only routing keys in internal nodes, maximizing fan-out per 8 KB disk page so even millions of rows sit at height 3 to 4. Second, all data pointers live in sequentially linked leaf nodes, making range scans (BETWEEN, <, >, prefix LIKE, and ORDER BY) fast sequential disk reads. Hash indexes give O(1) exact equality lookups, but cannot answer range predicates or sorted scans."*
- **Correctness**: `5/5` (exact, accurate).
- **Depth**: `5/5` (fan-out, disk pages, linked leaf nodes, range predicates, O(1) hash trade-off).
- **Relevance**: `5/5` (every clause directly answers the question).
- **Clarity**: `5/5` (structured "two main reasons" flow).
- **Weighted Total**: **`100 / 100`** *(or `5, 4, 5, 5` = `95 / 100` if slightly less quantitative)*.

---

## 4. Interpreting Final Study Metrics (`/admin/study`)

| Metric | Target Range (Strong Thesis Result) | What It Proves in Your Viva |
| :--- | :---: | :--- |
| **Human vs. Human $\kappa_w$** | `0.61 – 0.85` (Substantial–Almost Perfect) | Your rubric itself is clear and reproducible between human graders. |
| **AI vs. Mean Human Pearson $r$** | `≥ 0.70` | DeepSeek V3 ranks strong vs. weak student answers consistently with human experts. |
| **AI vs. Mean Human Total MAE** | `≤ 10 – 12` points (on 0–100 scale) | AI score errors stay within ~1 grade band of average human judgment. |
