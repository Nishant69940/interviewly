# Interviewly — System Architecture, ER, DFD, Use-Case & State Diagrams

All diagrams below use standard **Mermaid** syntax. You can render and export them as crisp high-resolution PNG/SVG images for your thesis report and PPT slides at [https://mermaid.live](https://mermaid.live) or in VS Code / Markdown preview.

---

## 1. High-Level System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Client Browser (Chrome / Edge / Safari)"]
        UI["Next.js React UI (Inter + IBM Plex Mono)"]
        Speech["Web Speech API (STT + TTS 'Hear again')"]
        Draft["localStorage Draft Recovery"]
        UI <--> Speech
        UI <--> Draft
    end

    subgraph Server["Next.js 15 App Router Server"]
        MW["Edge Middleware (JWT + RBAC Guard)"]
        AuthAPI["Auth & Profile APIs (bcrypt + Rate Limiter)"]
        MockAPI["Mock Interview Orchestrator (/api/mocks/*)"]
        AdminAPI["Admin & Blind Study APIs (/api/admin/*)"]
        Scoring["Deterministic Scoring & Evidence Verifier (scoring.ts)"]
        Stats["Inter-Rater Stats Engine (Kappa, Pearson r, MAE)"]
        LLM["Provider-Agnostic LLM Adapter (llm.ts)"]
    end

    subgraph External["External & Persistence"]
        DeepSeek["DeepSeek V3 API (OpenAI-Compatible JSON)"]
        DB[("Prisma ORM (SQLite Local / Neon PostgreSQL)")]
    end

    Client -->|"HTTPS + HttpOnly Cookie"| MW
    MW --> AuthAPI
    MW --> MockAPI
    MW --> AdminAPI
    AuthAPI --> DB
    MockAPI --> Scoring
    MockAPI --> LLM
    MockAPI --> DB
    AdminAPI --> Stats
    AdminAPI --> LLM
    AdminAPI --> DB
    LLM -->|"20s Timeout + Anti-Injection Prompt"| DeepSeek
```

---

## 2. Full Entity-Relationship (ER) Diagram (9 Prisma Models)

```mermaid
erDiagram
    User ||--o{ TopicProgress : tracks
    User ||--o{ MockSession : takes
    User ||--o{ BlindRating : submits

    Subject ||--o{ Topic : contains
    Subject ||--o{ Question : has
    Subject ||--o{ MockSession : scopes

    Topic ||--o{ TopicProgress : progress_on
    Topic ||--o{ Question : links_to

    MockSession ||--o{ SessionTurn : contains
    SessionTurn ||--o| AnswerScore : evaluated_by
    SessionTurn ||--o{ BlindRating : rated_in

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        string role "STUDENT | RATER | ADMIN"
        string resumeText
        datetime createdAt
    }

    Subject {
        string id PK
        string slug UK "dbms|os|cn|oops|dsa|frontend"
        string name
        string description
        int orderIndex
    }

    Topic {
        string id PK
        string subjectId FK
        int orderIndex
        string title
        string summary
        string workedExample
        string commonMistake
    }

    TopicProgress {
        string id PK
        string userId FK
        string topicId FK
        boolean completed
        datetime updatedAt
    }

    Question {
        string id PK
        string subjectId FK
        string topicId FK
        string difficulty "EASY | MEDIUM | HARD"
        string prompt
        string modelAnswer
        string keyPointsJson
        boolean isPracticeEligible
    }

    MockSession {
        string id PK
        string userId FK
        string subjectId FK
        string targetRole
        string difficulty
        int durationMin "10 | 15 | 20"
        string status "ACTIVE | COMPLETED | TIMED_OUT | ENDED_EARLY"
        datetime startedAt
        datetime endsAt
        int totalScore
        boolean isSample
        int promptTokens
        int completionTokens
        int totalLatencyMs
    }

    SessionTurn {
        string id PK
        string sessionId FK
        int turnIndex "1..5"
        boolean isFollowUp
        string topicTitle
        string questionText
        string keyPointsJson
        string answerText
        string inputMode "VOICE | TEXT | MIXED"
        boolean inStudySet
        int studyOrder
    }

    AnswerScore {
        string id PK
        string turnId FK
        string status "PENDING | SCORED | FAILED"
        int correctness "0..5 (w=40)"
        int depth "0..5 (w=25)"
        int relevance "0..5 (w=20)"
        int clarity "0..5 (w=15)"
        int weightedTotal "0..100"
        string whatYouSaid
        string quotedEvidence
        boolean evidenceVerified
        string whatToAdd
        string trySaying
    }

    BlindRating {
        string id PK
        string turnId FK
        string raterId FK
        int correctness "0..5"
        int depth "0..5"
        int relevance "0..5"
        int clarity "0..5"
        int weightedTotal "0..100"
        boolean locked
    }
```

---

## 3. Data Flow Diagram — Level 0 (Context Diagram)

```mermaid
flowchart LR
    Student["Student Candidate"]
    Rater["Blind Human Rater"]
    Admin["Faculty Admin"]
    System(("Interviewly Platform"))
    LLM["DeepSeek V3 LLM API"]

    Student -->|"Credentials, Voice/Text Answers, Resume"| System
    System -->|"Study Notes, Adaptive Questions, Rubric Report"| Student
    Rater -->|"0–5 Blind Rubric Ratings"| System
    System -->|"Anonymized Answers, Agreement Metrics (When Unlocked)"| Rater
    Admin -->|"Curated Q&As, Bulk CSV, Study Pool Controls"| System
    System -->|"Telemetry, User Directory, Study CSV Export"| Admin
    System -->|"Question + Key Points + Candidate Answer"| LLM
    LLM -->|"Structured JSON Follow-Up / 0–5 Rubric Scores"| System
```

---

## 4. Data Flow Diagram — Level 1 (Core Processes)

```mermaid
flowchart TD
    S["Student"] --> P1["1.0 Auth & RBAC"]
    P1 --> D1[("D1: Users")]

    S --> P2["2.0 Prepare & Untimed Practice"]
    D2[("D2: Subjects, Topics & Question Bank")] --> P2
    P2 --> D1

    S --> P3["3.0 Timed Adaptive Interview Engine"]
    D2 --> P3
    P3 <--> EXT["DeepSeek V3 Adapter"]
    P3 --> P4["4.0 Deterministic Scorer & Quote Verifier"]
    P4 --> D3[("D3: MockSessions, Turns & AnswerScores")]
    D3 --> P5["5.0 Report & Progress Analytics"]
    P5 --> S

    Admin["Admin"] --> P6["6.0 Question Bank & Study Pool Manager"]
    P6 --> D2
    P6 --> D3

    Rater["Rater A & Rater B"] --> P7["7.0 Double-Blind Rating & Lock Gate"]
    D3 -->|"Anonymized Answer Only"| P7
    P7 --> D4[("D4: BlindRatings")]
    D3 --> P8["8.0 Inter-Rater Metrics & CSV Exporter"]
    D4 --> P8
    P8 -->|"Kappa, Pearson r, MAE, CSV"| Admin
```

---

## 5. Role-Based Use-Case Overview

```mermaid
flowchart LR
    subgraph Actors
        ST["Student"]
        RT["Rater (Faculty / Senior)"]
        AD["Admin"]
    end

    subgraph CandidateUC["Candidate Features"]
        UC1["Read 36 Prepare Topics & Track Progress"]
        UC2["Untimed Self-Check Practice (60+ Qs)"]
        UC3["Configure & Run Timed Voice/Text Mock"]
        UC4["Inspect Evidence-Grounded Report & Print PDF"]
        UC5["Track Score Trends & Weak Topics"]
    end

    subgraph StudyUC["Empirical Evaluation Study"]
        UC6["Rate Anonymized Study Answers Blindly"]
        UC7["View Unlocked Kappa / Pearson r / MAE & Export CSV"]
    end

    subgraph AdminUC["Administration"]
        UC8["CRUD Questions & Bulk CSV Import"]
        UC9["Manage Study Pool (Clear Demo / Sample Real)"]
        UC10["View User Directory & Test Live LLM Provider"]
    end

    ST --> UC1 & UC2 & UC3 & UC4 & UC5
    RT --> UC6 & UC7
    AD --> UC6 & UC7 & UC8 & UC9 & UC10
```

---

## 6. Mock Session Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : POST /api/mocks (endsAt = now + duration)
    ACTIVE --> EVALUATING : Candidate submits answer (Turn 1..5)
    EVALUATING --> ACTIVE : Turn < 5 & time remaining (Create Follow-Up Turn)
    EVALUATING --> COMPLETED : Turn 5 answered (computeSessionSummary)
    ACTIVE --> ENDED_EARLY : Candidate clicks End Interview (clean empty turn)
    ACTIVE --> TIMED_OUT : Countdown hits 00:00 or expireStaleSessions()
    COMPLETED --> REPORT_READY : All answered turns SCORED
    ENDED_EARLY --> REPORT_READY : Score draft & summarize
    TIMED_OUT --> REPORT_READY : Score completed turns
    REPORT_READY --> RETRYING : Turn status == FAILED -> POST /retry-score
    RETRYING --> REPORT_READY : Re-scored & totalScore recomputed
    REPORT_READY --> [*]
```
