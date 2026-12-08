export interface CheatSheetSection {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SubjectCheatSheet {
  slug: string;
  name: string;
  tagline: string;
  sections: CheatSheetSection[];
  rapidFireTraps: string[];
}

export const PLACEMENT_CHEATSHEETS: SubjectCheatSheet[] = [
  {
    slug: "dbms",
    name: "DBMS",
    tagline: "Normalization, Indexing, ACID Isolation Matrix & SQL Joins",
    sections: [
      {
        title: "ACID Isolation Levels × Read Anomalies",
        headers: ["Level", "Dirty Read", "Non-Repeatable Read", "Phantom Read", "Default In"],
        rows: [
          ["Read Uncommitted", "Yes", "Yes", "Yes", "Rarely used"],
          ["Read Committed", "No", "Yes", "Yes", "PostgreSQL, Oracle"],
          ["Repeatable Read", "No", "No", "SQL Std: Yes (InnoDB: No*)", "MySQL InnoDB"],
          ["Serializable", "No", "No", "No", "Strict ledgers"],
        ],
      },
      {
        title: "SQL Execution Order (Logical vs. Written)",
        headers: ["Step", "Clause", "Interview Note"],
        rows: [
          ["1", "FROM / JOIN", "Combines base tables & applies ON predicates"],
          ["2", "WHERE", "Filters raw rows BEFORE grouping (no aggregates allowed)"],
          ["3", "GROUP BY", "Buckets rows into groups"],
          ["4", "HAVING", "Filters grouped buckets AFTER aggregates (COUNT/SUM)"],
          ["5", "SELECT / DISTINCT", "Projects columns & computes aliases"],
          ["6", "ORDER BY / LIMIT", "Sorts final result & caps row count"],
        ],
      },
    ],
    rapidFireTraps: [
      "3NF ≠ BCNF: BCNF requires EVERY non-trivial determinant X → Y to have X as a superkey.",
      "Hash Indexes only accelerate '=' equality—they CANNOT answer BETWEEN, <, >, or ORDER BY.",
      "Strict 2PL prevents cascading aborts & guarantees serializability, but does NOT prevent deadlocks.",
      "WAL (Write-Ahead Logging) flushes log BEFORE dirty data pages → REDO = Durability, UNDO = Atomicity.",
    ],
  },
  {
    slug: "os",
    name: "Operating Systems",
    tagline: "Processes, Threads, Synchronization, Deadlocks & Paging",
    sections: [
      {
        title: "Process vs. Thread Sharing Cheat Table",
        headers: ["Resource", "Shared Across Threads?", "Notes"],
        rows: [
          ["Code (Text) & Global Data", "Yes", "Read-only code; globals require synchronization"],
          ["Heap & Open File Descriptors", "Yes", "Shared malloc heap & sockets"],
          ["Stack, PC & CPU Registers", "No (Private)", "Every thread has its own call frames & local vars"],
          ["Virtual Address Space / PID", "Yes (Same Process)", "No TLB flush on intra-process thread switch"],
        ],
      },
      {
        title: "4 Coffman Deadlock Conditions & Practical Fixes",
        headers: ["Condition", "Meaning", "How to Break It"],
        rows: [
          ["Mutual Exclusion", "Resource held exclusively", "Use lock-free atomics / read-only copies"],
          ["Hold and Wait", "Hold A while waiting for B", "Acquire all locks atomically (`std::scoped_lock`)"],
          ["No Preemption", "Locks cannot be forcibly taken", "Use `try_lock` with timeout & backoff"],
          ["Circular Wait", "Cycle in wait-for graph", "Enforce global lock ordering (most practical!)"],
        ],
      },
    ],
    rapidFireTraps: [
      "Mutex has ownership (only locker unlocks) + supports Priority Inheritance; Semaphore is a signaling counter.",
      "Thrashing happens when Σ(Working Sets) > Physical RAM → adding more processes drops CPU utilization.",
      "Paging eliminates External Fragmentation, but introduces small Internal Fragmentation on the last page.",
      "Copy-on-Write (CoW) shares read-only physical pages on fork() until the first write triggers a single-page copy.",
    ],
  },
  {
    slug: "cn",
    name: "Computer Networks",
    tagline: "TCP/UDP, HTTP/2 & HTTP/3, TLS 1.3, DNS & Status Codes",
    sections: [
      {
        title: "Must-Know HTTP Status Codes",
        headers: ["Code", "Name", "Exact Meaning in Interviews"],
        rows: [
          ["200 / 201", "OK / Created", "Success / New resource persisted (POST)"],
          ["301 / 302", "Moved Permanently / Found", "Permanent (cached) vs. Temporary redirect"],
          ["304", "Not Modified", "ETag/If-Modified-Since matched — reuse client cache"],
          ["400 / 422", "Bad Request / Unprocessable", "Malformed syntax / Schema validation failed"],
          ["401 vs 403", "Unauthorized vs Forbidden", "401 = Not logged in; 403 = Logged in, no permission"],
          ["423 / 429", "Locked / Too Many Requests", "Resource locked (blind study gate!) / Rate limit hit"],
          ["502 / 503 / 504", "Bad Gateway / Unavail / Timeout", "Upstream crash / Overloaded / Upstream timed out"],
        ],
      },
      {
        title: "OSI 7 Layers Mapped to Protocols",
        headers: ["Layer", "Name", "Key Protocols / Hardware"],
        rows: [
          ["7–5", "Application / Session", "HTTP/HTTPS, DNS, SMTP, WebSockets, gRPC, TLS"],
          ["4", "Transport", "TCP (reliable stream), UDP / QUIC (fast datagrams)"],
          ["3", "Network", "IPv4, IPv6, ICMP, Routers, BGP"],
          ["2", "Data Link", "Ethernet, Wi-Fi (802.11), ARP, MAC addresses, Switches"],
        ],
      },
    ],
    rapidFireTraps: [
      "HTTPS does NOT encrypt bulk data with RSA—asymmetric ECDHE runs only in handshake; data uses symmetric AES-GCM.",
      "Flow Control (rwnd) protects a slow receiver; Congestion Control (cwnd) protects shared network routers.",
      "TIME_WAIT lasts 2×MSL so delayed duplicate packets from an old socket never corrupt a new connection.",
      "HTTP/2 solves application-layer HOL blocking, but TCP still causes transport-layer HOL blocking (solved by HTTP/3 QUIC).",
    ],
  },
  {
    slug: "oops",
    name: "Object-Oriented Programming",
    tagline: "4 Pillars, SOLID, vtables, Patterns & Memory/GC",
    sections: [
      {
        title: "SOLID 10-Second Reference Map",
        headers: ["Principle", "One-Line Rule", "Keyword to Remember"],
        rows: [
          ["SRP", "One class = one cohesive responsibility / reason to change", "Cohesion"],
          ["OCP", "Open for extension, closed for modifying tested code", "Polymorphism / Strategy"],
          ["LSP", "Subtypes must honor base class contracts without surprises", "No Square-extends-Rectangle"],
          ["ISP", "Many small focused interfaces beat one bloated interface", "No dummy methods"],
          ["DIP", "High-level logic depends on abstractions, not concrete clients", "Dependency Injection"],
        ],
      },
      {
        title: "C++ vs. Java Key OOP Differences",
        headers: ["Feature", "C++", "Java"],
        rows: [
          ["Default Method Dispatch", "Static (must write `virtual` for vtable)", "Dynamic by default (except static/final/private)"],
          ["Memory Management", "Manual / Deterministic RAII smart pointers", "Automatic Generational Tracing GC"],
          ["Multiple Inheritance", "Supported (`virtual` base fixes diamond)", "Single class + multiple interfaces"],
          ["Destructors", "Deterministic `~Class()` (make virtual!)", "No deterministic destructor (try-with-resources)"],
        ],
      },
    ],
    rapidFireTraps: [
      "Always declare a `virtual` destructor on C++ base classes deleted through base pointers.",
      "Favor Composition ('has-a') over Inheritance ('is-a') whenever reuse—not substitutability—is the goal.",
      "Garbage-collected languages (Java/JS) STILL leak memory via forgotten event listeners, timers, or unbounded caches.",
      "Getters/setters on every private field is NOT real encapsulation—enforcing invariants is.",
    ],
  },
  {
    slug: "dsa",
    name: "DSA (Conceptual)",
    tagline: "Big-O Cheat Table, Sorting, Graphs & Problem-to-Structure Map",
    sections: [
      {
        title: "Core Data Structure Time Complexity Matrix",
        headers: ["Structure", "Access / Lookup", "Insert", "Delete", "Best Feature"],
        rows: [
          ["Dynamic Array", "O(1) index", "O(1) amortized end", "O(n) mid", "CPU cache locality"],
          ["Hash Table", "O(1) avg / O(n) worst", "O(1) avg", "O(1) avg", "Exact key lookup"],
          ["Balanced BST", "O(log n) worst", "O(log n) worst", "O(log n) worst", "Sorted order + range queries"],
          ["Binary Heap", "O(1) min/max peek", "O(log n)", "O(log n) pop", "Top-K & Priority Queue (build O(N))"],
          ["Trie (Radix)", "O(L) word len", "O(L)", "O(L)", "Prefix search & autocomplete"],
          ["Union-Find (DSU)", "O(α(n)) ≈ O(1)", "O(α(n)) union", "N/A", "Connected components & Kruskal MST"],
        ],
      },
      {
        title: "Sorting Algorithms Quick Comparison",
        headers: ["Algorithm", "Average", "Worst", "Space", "Stable?"],
        rows: [
          ["Merge Sort", "O(n log n)", "O(n log n)", "O(n) / O(1) LL", "Yes"],
          ["Quick Sort", "O(n log n)", "O(n²)", "O(log n) stack", "No"],
          ["Heap Sort", "O(n log n)", "O(n log n)", "O(1)", "No"],
          ["TimSort (Python/Java)", "O(n log n)", "O(n log n)", "O(n)", "Yes (O(n) nearly sorted)"],
        ],
      },
    ],
    rapidFireTraps: [
      "Building a Binary Heap from an unsorted array takes O(N) via bottom-up heapify, NOT O(N log N).",
      "Top-K LARGEST elements uses a MIN-Heap of size K in O(N log K) time and O(K) space.",
      "Dijkstra FAILS on negative edge weights; use Bellman-Ford (O(V·E)) when negative edges exist.",
      "Amortized O(1) (dynamic array doubling) still has occasional O(n) worst-case resize latency spikes.",
    ],
  },
  {
    slug: "frontend",
    name: "Frontend",
    tagline: "Event Loop, Browser Rendering, React Hooks & Web Security",
    sections: [
      {
        title: "Core Web Vitals Targets",
        headers: ["Metric", "Measures", "Good Target", "Top Optimization"],
        rows: [
          ["LCP", "Largest Contentful Paint (loading)", "≤ 2.5 sec", "SSR/RSC, preload hero image, CDN caching"],
          ["INP", "Interaction to Next Paint (responsiveness)", "≤ 200 ms", "Avoid long sync JS tasks, yield / code-split"],
          ["CLS", "Cumulative Layout Shift (stability)", "≤ 0.1", "Explicit width/height, `font-display: swap`"],
        ],
      },
      {
        title: "Browser Storage & Auth Token Security",
        headers: ["Storage", "Size", "Sent to Server?", "JS Accessible (XSS Risk)?", "Use For"],
        rows: [
          ["HttpOnly Cookie", "~4 KB", "Yes (automatic)", "NO (XSS-safe!)", "Session JWTs / Auth tokens"],
          ["localStorage", "~5–10 MB", "No", "YES (unsafe for JWTs)", "Drafts, theme/UI prefs"],
          ["sessionStorage", "~5 MB", "No", "YES (per-tab)", "Temporary multi-step form state"],
        ],
      },
    ],
    rapidFireTraps: [
      "Microtasks (`Promise.then`, `await`) drain COMPLETELY before the next Macrotask (`setTimeout(..., 0)`).",
      "Animate `transform` and `opacity` (GPU compositor)—avoid animating `top`/`left`/`width` (triggers Reflow).",
      "React Hooks are tracked by call order on the Fiber node—never call hooks conditionally or inside loops.",
      "Never use array index as a React `key` on mutable/sortable lists; use a stable unique domain ID.",
    ],
  },
  {
    slug: "lld",
    name: "System Design (LLD)",
    tagline: "Machine Coding, Concurrency Safety, Rate Limiters, Ledgers & State Machines",
    sections: [
      {
        title: "Classic LLD Rounds → Core Patterns & Concurrency Traps",
        headers: ["LLD Problem", "Key Patterns", "Critical Edge Case Interviewers Probe"],
        rows: [
          ["Parking Lot", "Strategy (Slot + Pricing), State (Ticket)", "Concurrent cars at Gate A & B grabbing last EV spot"],
          ["BookMyShow / Seat Hold", "Two-Phase Hold (TTL) + State Machine", "Deadlock if multi-seat locks aren't sorted by seatId"],
          ["Rate Limiter", "Strategy (Token Bucket / Sliding Window)", "Wall-clock jump (`Date.now()`) & unbounded key memory"],
          ["LRU / TTL Cache", "HashMap + Doubly Linked List (Sentinels)", "Lazy vs active TTL eviction & lock striping under load"],
          ["Splitwise / Ledger", "Strategy (Split) + Append-Only Ledger", "Integer paise + remainder split (never float!); Idempotency-Key"],
          ["Notification Bus", "Observer + Channel Strategy + Retry/DLQ", "Exponential backoff WITH jitter + deduplication by eventId"],
        ],
      },
      {
        title: "Choosing Concurrency Control in LLD",
        headers: ["Strategy", "Mechanism", "Best Fit"],
        rows: [
          ["Optimistic Lock (CAS)", "UPDATE ... WHERE version = expected", "Low contention (profile edits, normal bookings)"],
          ["Pessimistic Lock", "SELECT ... FOR UPDATE (sorted IDs!)", "High hot-spot contention (flash sales, concert seats)"],
          ["Idempotency Key", "Store key + payload hash + response", "Payment APIs & retryable webhooks"],
          ["Monotonic Lazy Refill", "Compute tokens on demand via hrtime", "O(1) memory Token Bucket with zero background timers"],
        ],
      },
    ],
    rapidFireTraps: [
      "Always sort resource IDs before locking multiple rows/seats to mathematically prevent Circular Wait deadlocks.",
      "Never store currency as float/double—use integer minor units (paise/cents) and distribute rounding remainders cleanly.",
      "Use monotonic clocks for rate-limiter refill math so NTP clock skew never yields negative elapsed time.",
      "Add random full jitter to exponential backoff so 5,000 failed workers never retry in lockstep (thundering herd).",
      "Don't over-engineer: add an interface only where requirements show real variation (pricing, channels, allocation).",
    ],
  },
];
