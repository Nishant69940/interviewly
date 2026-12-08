export interface CuratedFollowUp {
  topicTitle: string;
  questionText: string;
  keyPoints: string[];
  triggers: string[];
}

const FOLLOWUP_BANK: Record<string, CuratedFollowUp[]> = {
  dbms: [
    {
      topicTitle: "DBMS · Composite Index & SARGability",
      questionText:
        "Follow-up on indexing: Suppose a query filters `WHERE LOWER(email) = ...` on a 40M-row table that already has a B+ Tree index on `email`. Why does Postgres still do a Sequential Scan, and how do you fix it without locking production writes?",
      keyPoints: [
        "Function wrapper on indexed column makes predicate non-SARGable",
        "Verify plan via EXPLAIN ANALYZE",
        "Create functional index CONCURRENTLY or normalize values on write",
      ],
      triggers: ["index", "b+", "btree", "scan", "query", "join", "select"],
    },
    {
      topicTitle: "DBMS · Write Skew & Isolation",
      questionText:
        "Digging deeper into concurrency: Under Snapshot Isolation (MVCC), why can two transactions both read an invariant, modify disjoint rows, and commit an invalid state (Write Skew) — and how do you prevent it?",
      keyPoints: [
        "Snapshot Isolation prevents dirty/non-repeatable reads but allows disjoint-row write skew",
        "Use SELECT ... FOR UPDATE on conflicting rows or Serializable Snapshot Isolation (SSI)",
        "Trade-off: extra lock contention or serialization retry aborts",
      ],
      triggers: ["acid", "isolation", "mvcc", "lock", "2pl", "transaction", "phantom", "dirty"],
    },
    {
      topicTitle: "DBMS · Crash Recovery & WAL",
      questionText:
        "What happens if the database server loses power 5 milliseconds after returning COMMIT to the client, before dirty buffer-pool pages are flushed to the main table file?",
      keyPoints: [
        "Write-Ahead Log (WAL) sequentially appends and fsyncs commit record before acknowledging",
        "On restart, REDO replays committed log entries (Durability)",
        "UNDO rolls back uncommitted dirty writes (Atomicity)",
      ],
      triggers: ["wal", "durability", "crash", "commit", "buffer", "disk", "atomicity"],
    },
    {
      topicTitle: "DBMS · N+1 Queries & Covering Indexes",
      questionText:
        "If an endpoint shows 1,000 sub-2ms queries per request and saturates database CPU, how do you distinguish an N+1 query bug from a missing index — and when does a Covering Index eliminate heap lookups altogether?",
      keyPoints: [
        "N+1 fires repeated round-trip queries in a loop; fix with JOIN or IN (...) batching",
        "Covering index includes all queried columns enabling an Index-Only Scan",
        "Trade-off: wider index increases storage and write amplification on INSERT/UPDATE",
      ],
      triggers: ["join", "orm", "normal", "denormal", "shard", "latency", "cpu"],
    },
    {
      topicTitle: "DBMS · Sharding Hot-Spots",
      questionText:
        "If you horizontally shard a high-write orders table across 8 nodes, why is `created_at` (timestamp) a dangerous shard key, and what cross-shard trade-off do you accept when switching to `hash(user_id)`?",
      keyPoints: [
        "Monotonic timestamp routes all new inserts to one hot shard",
        "Hashing user_id distributes writes evenly across all shards",
        "Trade-off: global date-range queries now require scatter-gather across all shards",
      ],
      triggers: ["shard", "nosql", "scale", "partition", "write"],
    },
  ],
  os: [
    {
      topicTitle: "OS · TLB & Process vs Thread Switching",
      questionText:
        "Following up on scheduling: Beyond saving registers, why does switching between two processes hurt application performance more than switching between two threads of the same process?",
      keyPoints: [
        "Process switch swaps virtual address space / page table base register (CR3)",
        "Invalidates non-global TLB entries and causes cold cache misses afterward",
        "Same-process threads reuse identical page tables and virtual mappings",
      ],
      triggers: ["process", "thread", "context", "switch", "schedule", "cpu"],
    },
    {
      topicTitle: "OS · Deadlock Prevention in Practice",
      questionText:
        "Suppose two worker threads acquire multiple mutexes in different orders and occasionally deadlock under peak load. Which Coffman condition is cleanest to break in production code, and why?",
      keyPoints: [
        "Break Circular Wait by enforcing a strict global lock acquisition ordering",
        "Avoids deadlock without sacrificing mutual exclusion",
        "Can pair with timed try_lock / backoff when external ordering isn't possible",
      ],
      triggers: ["deadlock", "mutex", "lock", "semaphore", "coffman", "race", "critical"],
    },
    {
      topicTitle: "OS · Thrashing & Working Sets",
      questionText:
        "A production container has 98% disk I/O wait and near-0% useful CPU work when 12 workers run simultaneously. How does the OS working-set model explain this collapse, and what exact metric confirms it?",
      keyPoints: [
        "Combined active working sets exceed physical RAM triggering major page-fault thrashing",
        "Confirm via vmstat si/so swap activity and major page-fault rate",
        "Remediate by reducing worker concurrency or increasing memory limits",
      ],
      triggers: ["paging", "virtual", "memory", "thrash", "ram", "page", "swap"],
    },
    {
      topicTitle: "OS · Unlinked Open Files & Inodes",
      questionText:
        "You delete a 30 GB log file on Linux to fix a full disk, yet `df -h` still reports 100% disk usage. Using POSIX inode semantics, explain why the blocks weren't freed and how you reclaim them safely.",
      keyPoints: [
        "A running process still holds an open file descriptor to the unlinked inode",
        "Kernel frees blocks only when both link count and open FD count reach zero",
        "Locate via lsof +L1 and reload/restart process or truncate safely",
      ],
      triggers: ["inode", "file", "disk", "journal", "link", "fd", "zombie", "orphan"],
    },
  ],
  cn: [
    {
      topicTitle: "CN · TIME_WAIT & Ephemeral Port Exhaustion",
      questionText:
        "Follow-up on TCP lifecycle: If your backend opens 3,000 short-lived outbound HTTP connections per second without Keep-Alive, why do calls suddenly fail with `EADDRNOTAVAIL` — and what is the proper fix?",
      keyPoints: [
        "Closed client sockets linger in TIME_WAIT (2×MSL) exhausting ephemeral ports",
        "TIME_WAIT prevents delayed duplicate packets from corrupting new connections",
        "Fix at application layer via HTTP Keep-Alive persistent connection pooling",
      ],
      triggers: ["tcp", "handshake", "syn", "fin", "time_wait", "socket", "port"],
    },
    {
      topicTitle: "CN · Flow vs Congestion Control",
      questionText:
        "Under packet loss on a congested WAN link, how does TCP distinguish receiver buffer pressure from network router congestion, and why does `min(rwnd, cwnd)` govern in-flight bytes?",
      keyPoints: [
        "rwnd (advertised window) enforces end-to-end flow control for the receiver",
        "cwnd adapts via slow start and AIMD to prevent network congestion collapse",
        "Effective send window is capped at min(rwnd, cwnd)",
      ],
      triggers: ["congestion", "flow", "window", "cwnd", "rwnd", "packet", "udp", "quic"],
    },
    {
      topicTitle: "CN · TLS 1.3 & Symmetric vs Asymmetric Crypto",
      questionText:
        "Why does HTTPS avoid encrypting actual HTTP request/response bodies with RSA, and how does TLS 1.3 cut handshake latency compared to TLS 1.2?",
      keyPoints: [
        "Asymmetric ECDHE runs only during handshake for key exchange and forward secrecy",
        "Bulk data uses fast symmetric AEAD ciphers (AES-GCM / ChaCha20)",
        "TLS 1.3 reduces handshake to 1-RTT (and 0-RTT resumption) by sending key share in ClientHello",
      ],
      triggers: ["tls", "https", "http", "ssl", "dns", "ttl", "cors", "proxy", "cdn"],
    },
    {
      topicTitle: "CN · DNS TTL Cutover & Stale Caches",
      questionText:
        "If you switch your server's IP in DNS during an outage, why might 35% of users keep hitting the dead IP for hours — and what operational pattern prevents this?",
      keyPoints: [
        "ISP recursive resolvers and OS caches honor the previous record's TTL",
        "Pre-lower TTL to 60–300s well ahead of planned migrations",
        "Or keep a stable load balancer / Anycast front IP and drain unhealthy backend targets",
      ],
      triggers: ["dns", "cache", "load", "balancer", "proxy", "websocket", "grpc", "rest"],
    },
  ],
  oops: [
    {
      topicTitle: "OOPs · Composition vs Fragile Inheritance",
      questionText:
        "Suppose a new `FreeTrialUser` subclass has to throw `UnsupportedOperationException` inside `chargeCard()`. Which SOLID principles break here, and how would you refactor using composition?",
      keyPoints: [
        "Violates Liskov Substitution Principle (LSP) and Interface Segregation (ISP)",
        "Split capabilities into cohesive interfaces or inject a BillingPlan strategy",
        "Eliminates runtime surprises when callers iterate over base types",
      ],
      triggers: ["solid", "lsp", "inherit", "composition", "polymorph", "interface", "abstract"],
    },
    {
      topicTitle: "OOPs · Runtime Dispatch & vtables",
      questionText:
        "Under the hood, how does runtime polymorphism resolve an overridden virtual method call in C++/Java, and what small runtime cost does it trade for extensibility?",
      keyPoints: [
        "Objects hold a hidden vptr pointing to their class's vtable of method addresses",
        "Virtual call performs an extra pointer indirection and can hinder compiler inlining",
        "Enables Open/Closed extensibility without branching on type tags",
      ],
      triggers: ["vtable", "virtual", "polymorph", "encapsul", "override", "overload"],
    },
    {
      topicTitle: "OOPs · GC Memory Leaks vs RAII",
      questionText:
        "Even in a garbage-collected runtime like Java or Node.js, how can a backend service still suffer a steady memory leak — and how do you isolate the retained references?",
      keyPoints: [
        "GC only frees objects unreachable from GC roots",
        "Unbounded caches, unremoved listeners, or global singletons keep graphs reachable",
        "Diff periodic heap snapshots / dominator trees and bound caches with LRU/TTL",
      ],
      triggers: ["gc", "garbage", "raii", "memory", "singleton", "pattern", "factory", "observer"],
    },
  ],
  dsa: [
    {
      topicTitle: "DSA · HashDoS & Collision Mitigation",
      questionText:
        "What happens to a Hash Map's O(1) guarantee if an attacker sends 10,000 keys that all collide into one bucket, and how do Java 8+ and modern runtimes defend against it?",
      keyPoints: [
        "Adversarial collisions degrade lookups/inserts to O(n) per op (O(n²) total)",
        "Java 8+ converts deep bucket chains into Red-Black Trees (O(log n) worst case)",
        "Modern runtimes also randomize hashing per process via SipHash",
      ],
      triggers: ["hash", "collision", "map", "table", "bst", "tree", "trie"],
    },
    {
      topicTitle: "DSA · Streaming Top-K with Fixed Memory",
      questionText:
        "If you must extract the Top 100 scores from a 50-million-row stream without loading all elements into RAM, why is a Min-Heap of size K superior to sorting or a Max-Heap?",
      keyPoints: [
        "Min-Heap of size K evicts the smallest top-K candidate in O(log K)",
        "Total time O(N log K) and space O(K) vs O(N log N) time / O(N) RAM for full sort",
        "Works cleanly on unbounded real-time streams",
      ],
      triggers: ["heap", "priority", "sort", "top", "amortized", "array", "complexity"],
    },
    {
      topicTitle: "DSA · Graph Cycles & Stack Overflow",
      questionText:
        "When running topological sort on a 20,000-node dependency graph, why can recursive DFS crash or loop — and how does iterative Kahn's Algorithm detect cycles cleanly?",
      keyPoints: [
        "Deep recursive DFS can overflow the fixed call stack",
        "Kahn's Algorithm tracks in-degrees with an explicit queue in O(V + E)",
        "If popped node count < V, a cycle is guaranteed to exist",
      ],
      triggers: ["bfs", "dfs", "graph", "shortest", "dijkstra", "dp", "dynamic", "cycle"],
    },
  ],
  frontend: [
    {
      topicTitle: "Frontend · Stale Closures & Effect Cleanup",
      questionText:
        "Why does a `setInterval` created inside `useEffect(..., [])` that calls `setCount(count + 1)` freeze at `1` forever, and how do you fix both the stale value and unmount cleanup?",
      keyPoints: [
        "Closure captures the initial render's count = 0 binding permanently",
        "Use functional state updater setCount(prev => prev + 1)",
        "Return clearInterval cleanup from useEffect to avoid timer leaks",
      ],
      triggers: ["closure", "hook", "effect", "event", "loop", "microtask", "promise", "react"],
    },
    {
      topicTitle: "Frontend · Layout Thrashing & INP",
      questionText:
        "Your DevTools flamegraph shows 600ms of repeated Reflow during a table filter animation. What causes layout thrashing, and which CSS/React techniques bring INP back under 200ms?",
      keyPoints: [
        "Interleaving DOM style mutations with geometric reads (offsetHeight) forces sync Reflow",
        "Animate compositor-only properties (transform/opacity) and batch reads before writes",
        "Virtualize long lists and wrap heavy filter updates in React useTransition",
      ],
      triggers: ["reflow", "render", "dom", "key", "reconcil", "vital", "inp", "lcp", "perf"],
    },
    {
      topicTitle: "Frontend · Auth Token Storage & XSS/CSRF",
      questionText:
        "Why is storing a session JWT in `localStorage` risky compared to an `HttpOnly; SameSite=Lax; Secure` cookie, and how does each flag neutralize XSS or CSRF?",
      keyPoints: [
        "Any XSS script can read localStorage directly; HttpOnly hides cookies from JS",
        "SameSite=Lax/Strict blocks forged cross-site state-changing requests (CSRF)",
        "Pair with strict CSP and output escaping for defense-in-depth",
      ],
      triggers: ["xss", "csrf", "cors", "cookie", "jwt", "security", "cache", "ssr", "rsc"],
    },
  ],
  lld: [
    {
      topicTitle: "LLD · Multi-Resource Deadlock Elimination",
      questionText:
        "Suppose User A tries to hold seats `[A1, A2]` while User B concurrently tries to hold `[A2, A1]`. How does your LLD guarantee zero database or mutex deadlocks under peak flash-sale concurrency?",
      keyPoints: [
        "Locking seats in user-clicked order creates a Circular Wait deadlock",
        "Deduplicate and sort seatIds globally before acquiring locks (SELECT FOR UPDATE / mutex)",
        "Use a short two-phase HELD (TTL) state so payment latency never holds locks open",
      ],
      triggers: ["book", "seat", "hold", "lock", "concurren", "inventory", "parking", "spot"],
    },
    {
      topicTitle: "LLD · Idempotency & Exact Money Invariants",
      questionText:
        "What if a flaky mobile client retries `POST /payments` twice with the same `Idempotency-Key` — and what if a buggy client reuses that key with a DIFFERENT rupee amount?",
      keyPoints: [
        "Persist Idempotency-Key + payload hash + serialized response in same ACID transaction",
        "Replay stored response when payload hash matches so customer isn't double-debited",
        "Reject mismatched payload reuse with 409 Conflict / 422 and store money as integer paise",
      ],
      triggers: ["money", "paise", "split", "ledger", "payment", "idempoten", "float", "price"],
    },
    {
      topicTitle: "LLD · Rate Limiter Clocks & Memory Bounds",
      questionText:
        "In an in-memory Token Bucket rate limiter, what breaks if you compute elapsed refill time with `Date.now()`, and how do you stop inactive client keys from leaking RAM over weeks?",
      keyPoints: [
        "Wall-clock Date.now() can jump backward on NTP sync; use monotonic clock or Redis Lua",
        "Cap map size with LRU eviction or combine lazy TTL expiry with periodic active sampling",
        "Lazy refill computes tokens on demand in O(1) space with zero background timers",
      ],
      triggers: ["rate", "limit", "token", "bucket", "window", "lru", "cache", "ttl", "evict"],
    },
    {
      topicTitle: "LLD · Jittered Retries & Poison-Pill Isolation",
      questionText:
        "When a downstream SMS provider recovers after a 60-second outage, why can fixed exponential backoff knock it down again, and how do you stop one bad payload from stalling valid OTP alerts?",
      keyPoints: [
        "Fixed backoff causes synchronized thundering-herd retries; add random Full Jitter",
        "Isolate high-priority OTP queues from promotional bulkheads + add Circuit Breaker",
        "Route exhausted failures to a Dead-Letter Queue (DLQ) with idempotent eventId dedup",
      ],
      triggers: ["notif", "queue", "event", "retry", "dlq", "bus", "observer", "elevator", "strategy"],
    },
  ],
};

function normalizeSubjectKey(subjectName: string): string {
  const lower = subjectName.toLowerCase();
  if (lower.includes("lld") || lower.includes("system design")) return "lld";
  if (lower.includes("dbms") || lower.includes("database")) return "dbms";
  if (lower.includes("operating") || lower === "os") return "os";
  if (lower.includes("network") || lower === "cn") return "cn";
  if (lower.includes("object") || lower.includes("oop")) return "oops";
  if (lower.includes("dsa") || lower.includes("data struct")) return "dsa";
  if (lower.includes("front")) return "frontend";
  return "dbms";
}

export function selectCuratedFollowUp(
  subjectName: string,
  previousQuestion: string,
  previousAnswer: string,
  turnIndex: number
): CuratedFollowUp {
  const key = normalizeSubjectKey(subjectName);
  const pool = FOLLOWUP_BANK[key] || FOLLOWUP_BANK.dbms;
  const combined = `${previousQuestion} ${previousAnswer}`.toLowerCase();
  const prevQ = previousQuestion.toLowerCase();

  // Score each candidate by trigger relevance while avoiding repeating the exact previous question
  const ranked = pool
    .map((item, idx) => {
      const triggerHits = item.triggers.reduce((acc, kw) => (combined.includes(kw) ? acc + 1 : acc), 0);
      const alreadyAskedPenalty =
        prevQ.includes(item.topicTitle.split("·")[1]?.trim().toLowerCase() || "___") ? -5 : 0;
      // Rotate tie-breaks deterministically by turnIndex so Turns 2..5 never repeat
      const turnBonus = (idx + turnIndex) % pool.length === 0 ? 0.5 : 0;
      return { item, score: triggerHits + alreadyAskedPenalty + turnBonus, idx };
    })
    .sort((a, b) => b.score - a.score || ((a.idx + turnIndex) % pool.length) - ((b.idx + turnIndex) % pool.length));

  const chosen = ranked[(Math.max(0, turnIndex - 2)) % Math.min(ranked.length, 3)]?.item || pool[turnIndex % pool.length];
  return chosen;
}
