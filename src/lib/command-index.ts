import { PLACEMENT_CHEATSHEETS } from "./cheatsheets";
import { SQL_CHALLENGES } from "./sql-catalog";

export type CommandCategory = "ACTION" | "TOPIC" | "SQL" | "CHEATSHEET";

export interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: CommandCategory;
  href: string;
  badge?: string;
  keywords: string;
}

const STUDY_TOPICS: { subject: string; slug: string; titles: string[] }[] = [
  {
    subject: "DBMS",
    slug: "dbms",
    titles: [
      "Normalization (1NF–BCNF)",
      "B+ Trees & Indexing",
      "ACID & Isolation Levels",
      "Concurrency & 2PL Locking",
      "Joins & Query Execution Plans",
      "SQL vs NoSQL & Sharding Trade-offs",
    ],
  },
  {
    subject: "Operating Systems",
    slug: "os",
    titles: [
      "Processes vs Threads",
      "Mutex, Semaphores & Race Conditions",
      "Deadlocks & Coffman Conditions",
      "Virtual Memory, Paging & Thrashing",
      "CPU Scheduling & Context Switching",
      "File Systems, Inodes & Journaling",
    ],
  },
  {
    subject: "Computer Networks",
    slug: "cn",
    titles: [
      "TCP 3-Way Handshake & Teardown",
      "TCP Flow vs Congestion Control",
      "DNS Resolution & Caching",
      "HTTP/HTTPS & TLS Handshake",
      "REST, WebSockets & gRPC Trade-offs",
      "Load Balancing, Reverse Proxies & CDNs",
    ],
  },
  {
    subject: "OOPs",
    slug: "oops",
    titles: [
      "Encapsulation vs Abstraction",
      "Runtime Polymorphism & vtables",
      "Inheritance vs Composition",
      "SOLID Principles in Practice",
      "Core Design Patterns (Factory, Strategy, Observer)",
      "Memory Management, RAII & Garbage Collection",
    ],
  },
  {
    subject: "DSA",
    slug: "dsa",
    titles: [
      "Hash Tables & Collision Resolution",
      "Heaps & Priority Queues",
      "BFS vs DFS & Shortest Paths",
      "Dynamic Programming Fundamentals",
      "Balanced BSTs, Tries & Prefix Search",
      "Amortized Complexity & Space-Time Trade-offs",
    ],
  },
  {
    subject: "Frontend",
    slug: "frontend",
    titles: [
      "JS Event Loop: Microtasks vs Macrotasks",
      "Closures & Lexical Scope",
      "React Reconciliation & Keys",
      "Browser Rendering Pipeline & Reflow",
      "Web Security: XSS, CSRF & CORS",
      "Web Performance, Caching & Core Web Vitals",
    ],
  },
  {
    subject: "System Design (LLD)",
    slug: "lld",
    titles: [
      "Domain Modeling, Entities & Extensible Interfaces",
      "Parking Lot & Elevator Dispatch (Strategy + State)",
      "Concurrency-Safe Ticket Booking & Inventory Hold",
      "Rate Limiter & Thread-Safe LRU / TTL Cache",
      "Splitwise / Ledger & Idempotent State Machines",
      "Notification Dispatcher, Event Bus & Retry / DLQ",
    ],
  },
];

export const COMMAND_PALETTE_ITEMS: CommandItem[] = [
  // Quick Actions
  {
    id: "action-mixed-mock",
    title: "Start Mixed Placement Mock",
    subtitle: "Configure a timed DBMS + OS + CN + OOPs + DSA interview or 1-click preset",
    category: "ACTION",
    href: "/mock",
    badge: "MOCK",
    keywords: "mock interview mixed placement preset sde intern backend frontend timed voice",
  },
  {
    id: "action-resume-grill",
    title: "Grill My Resume (PDF / Text)",
    subtitle: "Upload a PDF resume to synthesize project-specific technical questions",
    category: "ACTION",
    href: "/mock?style=RESUME_GRILL",
    badge: "RESUME",
    keywords: "resume pdf upload grill project defense architecture",
  },
  {
    id: "action-sql-lab",
    title: "Open SQL & B-Tree Query-Plan Lab",
    subtitle: "Execute live SQLite queries with syntax highlighting & EXPLAIN QUERY PLAN",
    category: "ACTION",
    href: "/sql-lab",
    badge: "SQL",
    keywords: "sql sandbox sqlite explain query plan btree index lab studio",
  },
  {
    id: "action-practice",
    title: "Practice Workbench (110 Q&As + Incidents)",
    subtitle: "Untimed drills & production debugging scenarios with AI rubric check",
    category: "ACTION",
    href: "/practice",
    badge: "PRACTICE",
    keywords: "practice questions flashcards mastery bookmarks rubric check untimed incidents debugging scenarios lld",
  },
  {
    id: "action-cheatsheets",
    title: "Last-Minute Placement Cheat Sheets",
    subtitle: "Printable night-before revision tables & rapid-fire traps across 7 subjects",
    category: "ACTION",
    href: "/prepare/cheatsheets",
    badge: "PDF",
    keywords: "cheat sheet revision printable pdf night before summary lld",
  },
  {
    id: "action-progress",
    title: "Skill Radar & Readiness Analytics",
    subtitle: "7-axis subject readiness radar, score trend, weak topics & SQL progress",
    category: "ACTION",
    href: "/progress",
    badge: "ANALYTICS",
    keywords: "progress radar chart trend weak topics scores history",
  },

  // All 36 Study Topics
  ...STUDY_TOPICS.flatMap((group) =>
    group.titles.map((title, idx) => ({
      id: `topic-${group.slug}-${idx + 1}`,
      title,
      subtitle: `${group.subject} · Topic ${idx + 1} of 6 · Deep Study Guide`,
      category: "TOPIC" as const,
      href: `/prepare/${group.slug}?topic=${idx + 1}`,
      badge: group.slug.toUpperCase(),
      keywords: `${group.subject} ${group.slug} ${title} study notes guide prepare`,
    }))
  ),

  // All 12 SQL Challenges (single source of truth from sql-catalog.ts)
  ...SQL_CHALLENGES.map((ch) => ({
    id: `sql-${ch.id}`,
    title: `#${String(ch.order).padStart(2, "0")} ${ch.title}`,
    subtitle: `${ch.difficulty} · ${ch.conceptTag}${ch.requiresIndex ? " · Index Scan Required" : ""}`,
    category: "SQL" as const,
    href: `/sql-lab?challenge=${ch.id}`,
    badge: ch.requiresIndex ? "INDEX REQ" : ch.difficulty,
    keywords: `sql challenge ${ch.order} ${ch.title} ${ch.conceptTag} ${ch.difficulty} ${ch.requiresIndex ? "sargable slow query optimize index" : ""}`,
  })),

  // All 6 Cheat Sheets
  ...PLACEMENT_CHEATSHEETS.map((sheet) => ({
    id: `sheet-${sheet.slug}`,
    title: `${sheet.name} Cheat Sheet`,
    subtitle: sheet.tagline,
    category: "CHEATSHEET" as const,
    href: `/prepare/cheatsheets?subject=${sheet.slug}`,
    badge: "SHEET",
    keywords: `cheat sheet ${sheet.name} ${sheet.slug} ${sheet.tagline} print revision`,
  })),
];
