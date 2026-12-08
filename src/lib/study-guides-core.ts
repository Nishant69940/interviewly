export interface TopicGuide {
  underTheHood: string[];
  comparisonTable: {
    title: string;
    headers: string[];
    rows: string[][];
  };
  codeOrTrace: {
    title: string;
    lang: string;
    code: string;
  };
  followUps: {
    question: string;
    answer: string;
  }[];
}

export const CORE_TOPIC_GUIDES: Record<string, TopicGuide> = {
  // ===================== DBMS (1..6) =====================
  "dbms:1": {
    underTheHood: [
      "Every normal form eliminates a specific class of functional dependency (FD) redundancy so updating one fact only touches one row instead of causing update, insertion, or deletion anomalies.",
      "1NF enforces atomic cell values and unique rows; 2NF removes partial dependencies on composite keys; 3NF removes transitive dependencies (A → B → C where B is non-prime); BCNF demands that EVERY non-trivial determinant X → Y has X as a superkey.",
      "In production OLTP systems (banking, bookings), engineers target 3NF/BCNF for write integrity, then selectively denormalize read-heavy reporting tables (OLAP) to avoid expensive multi-way joins.",
    ],
    comparisonTable: {
      title: "Normal Forms Quick Comparison",
      headers: ["Form", "Eliminates", "Core Rule", "Trade-Off"],
      rows: [
        ["1NF", "Repeating groups / arrays", "Every column holds atomic values", "More rows per entity"],
        ["2NF", "Partial key dependency", "Non-key attrs depend on FULL composite PK", "Extra join on composite keys"],
        ["3NF", "Transitive dependency", "No non-prime → non-prime dependency", "Preserves all FDs (dependency-preserving)"],
        ["BCNF", "Overlapping candidate key anomaly", "Every determinant X in X → Y is a superkey", "May lose dependency preservation"],
      ],
    },
    codeOrTrace: {
      title: "SQL Decomposition: Fixing a 3NF Transitive Dependency",
      lang: "SQL",
      code: `-- Before (3NF Violation: order_id -> student_id -> student_email)
-- Updating one student's email requires updating every order row!
Orders(order_id PK, student_id, student_email, total_inr)

-- After (3NF / BCNF: Zero update/insertion anomalies)
CREATE TABLE Students (
  student_id    INT PRIMARY KEY,
  student_email VARCHAR(120) UNIQUE NOT NULL
);

CREATE TABLE Orders (
  order_id   INT PRIMARY KEY,
  student_id INT NOT NULL REFERENCES Students(student_id),
  total_inr  NUMERIC(10,2) NOT NULL
);`,
    },
    followUps: [
      {
        question: "Can a table be in 3NF and still NOT be in BCNF?",
        answer: "Yes! When a table has overlapping composite candidate keys and a non-superkey attribute determines part of another candidate key. Example: (Student, Subject) → Professor, and Professor → Subject. Here Subject is prime so 3NF allows Professor → Subject, but Professor is not a superkey so BCNF rejects it.",
      },
      {
        question: "When would you intentionally denormalize a database in production?",
        answer: "In read-heavy analytics or high-traffic feed views where joining 5+ normalized tables on every request causes unacceptable p99 latency—for example storing an order_item_count or denormalized product_name snapshot on an invoice table.",
      },
    ],
  },
  "dbms:2": {
    underTheHood: [
      "Disk I/O reads fixed-size pages (typically 8 KB in PostgreSQL, 16 KB in InnoDB). A B+ Tree packs hundreds of routing keys per internal node (high fan-out) because internal nodes store NO row payload.",
      "With fan-out ~500, a 3-level B+ Tree addresses 500³ = 125 million rows in just 3–4 page reads (often 1–2 disk reads since root & level-1 stay pinned in RAM buffer pool).",
      "All leaf nodes form a doubly linked list in sorted key order, making BETWEEN, <, >, ORDER BY, and prefix LIKE ('abc%') blazingly fast sequential scans.",
    ],
    comparisonTable: {
      title: "B+ Tree vs. B-Tree vs. Hash Index",
      headers: ["Property", "B+ Tree (Default)", "B-Tree", "Hash Index"],
      rows: [
        ["Point Lookup (=)", "O(log n)", "O(log n)", "O(1) average"],
        ["Range Scan (BETWEEN, <, >)", "Fast (linked leaves)", "Slow (tree traversal)", "Not supported"],
        ["Internal Node Fan-out", "Very high (keys only)", "Lower (stores data ptrs)", "N/A (buckets)"],
        ["ORDER BY / Prefix LIKE", "Supported natively", "Partial", "Not supported"],
      ],
    },
    codeOrTrace: {
      title: "Composite Index Leftmost Prefix Rule (SQL)",
      lang: "SQL",
      code: `CREATE INDEX idx_orders_user_status_date
  ON orders (user_id, status, created_at);

-- USES INDEX (leftmost prefix matched):
SELECT * FROM orders WHERE user_id = 42 AND status = 'PAID';

-- FULL SCAN (skips leftmost column user_id!):
SELECT * FROM orders WHERE status = 'PAID' AND created_at > '2026-01-01';`,
    },
    followUps: [
      {
        question: "What is the difference between a Clustered and Non-Clustered (Secondary) index?",
        answer: "A clustered index physically orders the table's actual data rows by the index key (so a table can have only ONE, e.g., InnoDB Primary Key). A secondary index stores (indexed_key → primary_key/TID) and requires an extra lookup into the clustered index or heap unless it is a covering index.",
      },
      {
        question: "Why don't we just put an index on every column?",
        answer: "Every INSERT, UPDATE, and DELETE must update every affected B+ Tree (causing page splits and write amplification), indexes consume substantial disk/RAM buffer pool space, and low-cardinality columns (like boolean gender/active) rarely beat a sequential scan.",
      },
    ],
  },
  "dbms:3": {
    underTheHood: [
      "ACID ensures reliable concurrent transactions: Atomicity (all-or-nothing via UNDO log), Consistency (schema/domain invariants preserved), Isolation (concurrent transactions don't corrupt each other), and Durability (committed writes survive crashes via WAL/REDO log).",
      "Stronger isolation levels eliminate subtle concurrency bugs (Dirty Read, Non-Repeatable Read, Phantom Read, Write Skew) at the cost of higher lock contention or MVCC serialization retries.",
      "PostgreSQL and MySQL InnoDB rely heavily on MVCC (Multi-Version Concurrency Control) so readers inspect consistent historical snapshots without blocking writers.",
    ],
    comparisonTable: {
      title: "SQL Isolation Levels vs. Concurrency Anomalies",
      headers: ["Isolation Level", "Dirty Read", "Non-Repeatable Read", "Phantom Read", "Concurrency Cost"],
      rows: [
        ["Read Uncommitted", "Possible", "Possible", "Possible", "Lowest"],
        ["Read Committed (PG Default)", "Prevented", "Possible", "Possible", "Low"],
        ["Repeatable Read (MySQL Default)", "Prevented", "Prevented", "Possible (SQL std)*", "Medium"],
        ["Serializable", "Prevented", "Prevented", "Prevented", "Highest (retries/locks)"],
      ],
    },
    codeOrTrace: {
      title: "Phantom Read vs. Non-Repeatable Read Trace",
      lang: "SQL",
      code: `-- Transaction T1 (Read Committed)
BEGIN;
SELECT COUNT(*) FROM seats WHERE flight = 'AI101' AND status = 'FREE'; -- returns 3

  -- Meanwhile T2 inserts a new FREE seat and COMMITs!
  INSERT INTO seats VALUES ('14C', 'AI101', 'FREE'); COMMIT;

SELECT COUNT(*) FROM seats WHERE flight = 'AI101' AND status = 'FREE'; -- returns 4!
-- A NEW row matched the WHERE predicate -> PHANTOM READ.
COMMIT;`,
    },
    followUps: [
      {
        question: "How does InnoDB prevent Phantom Reads even under Repeatable Read?",
        answer: "InnoDB combines MVCC snapshots for plain SELECTs with Next-Key Locks (record lock + gap lock) on locking reads (SELECT ... FOR UPDATE), preventing another transaction from inserting new rows into the scanned key range.",
      },
      {
        question: "What is Write Skew and which isolation level stops it?",
        answer: "Write Skew occurs under Snapshot Isolation when two concurrent transactions read an overlapping condition (e.g., 'at least 1 doctor must remain on call'), then update DIFFERENT rows so the invariant breaks on commit. Only Serializable isolation (SSI or 2PL) or explicit SELECT FOR UPDATE prevents it.",
      },
    ],
  },
  "dbms:4": {
    underTheHood: [
      "Two-Phase Locking (2PL) divides every transaction into a Growing Phase (locks acquired, none released) and a Shrinking Phase (locks released, none acquired), which mathematically guarantees conflict serializability.",
      "Basic 2PL can still cause Cascading Rollbacks if T2 reads a value modified and unlocked early by T1 before T1 aborts. Strict 2PL solves this by holding all Exclusive (X) locks until COMMIT/ROLLBACK.",
      "Optimistic Concurrency Control (OCC) skips upfront locking and validates version numbers/timestamps at commit time—ideal when write conflicts are rare.",
    ],
    comparisonTable: {
      title: "Pessimistic Locking (2PL) vs. Optimistic (OCC / MVCC)",
      headers: ["Strategy", "Best Workload", "Conflict Handling", "Main Risk"],
      rows: [
        ["Strict 2PL (Pessimistic)", "High write contention (inventory, wallets)", "Blocks conflicting txns upfront", "Deadlocks & lock wait queues"],
        ["MVCC + OCC (Optimistic)", "Read-heavy / low write conflict", "Detects version mismatch at COMMIT & retries", "Wasted work under heavy contention"],
      ],
    },
    codeOrTrace: {
      title: "Preventing Lost Updates with SELECT ... FOR UPDATE vs. Optimistic Version",
      lang: "SQL",
      code: `-- Pessimistic Lock (Strict 2PL row lock)
BEGIN;
SELECT balance FROM wallets WHERE user_id = 7 FOR UPDATE;
UPDATE wallets SET balance = balance - 500 WHERE user_id = 7;
COMMIT;

-- Optimistic Compare-and-Swap (Zero long-held locks)
UPDATE wallets
SET balance = balance - 500, version = version + 1
WHERE user_id = 7 AND version = 12;
-- If affected_rows == 0 -> concurrent update occurred -> retry!`,
    },
    followUps: [
      {
        question: "If Strict 2PL guarantees serializability, can deadlocks still happen?",
        answer: "Yes! T1 acquires X-lock on Row A while T2 acquires X-lock on Row B, then each waits for the other's lock. DBMSes break deadlocks via wait-for graph cycle detection (aborting the cheaper victim) or lock_timeout.",
      },
      {
        question: "How do Shared (S) and Exclusive (X) locks interact?",
        answer: "Multiple transactions can hold S-locks on the same row simultaneously (readers don't block readers), but an X-lock is incompatible with both S and X locks.",
      },
    ],
  },
  "dbms:5": {
    underTheHood: [
      "A cost-based query optimizer parses SQL into a logical plan, consults table statistics (row count, column histograms/selectivity), and estimates CPU + I/O cost across physical join & scan algorithms.",
      "Three workhorse join algorithms: Nested Loop Join (small outer × indexed inner), Hash Join (builds hash table on smaller input in O(M+N) for equality joins), and Sort-Merge Join (sorts both inputs or exploits existing index order).",
      "Always inspect EXPLAIN ANALYZE (not just EXPLAIN): EXPLAIN shows estimated rows, whereas EXPLAIN ANALYZE executes the query and exposes stale statistics or disk spills.",
    ],
    comparisonTable: {
      title: "Physical SQL Join Algorithms",
      headers: ["Algorithm", "Time Complexity", "Best Scenario", "Limitation"],
      rows: [
        ["Nested Loop Join", "O(M · log N) indexed / O(M·N)", "Small outer table + indexed inner join key", "Catastrophic O(M·N) without inner index"],
        ["Hash Join", "O(M + N) average", "Large unsorted equality joins (a.id = b.id)", "Only supports '='; spills to disk if RAM exceeded"],
        ["Sort-Merge Join", "O(M log M + N log N)", "Inputs pre-sorted by index or range joins", "Needs sorting if no matching index"],
      ],
    },
    codeOrTrace: {
      title: "Reading PostgreSQL EXPLAIN ANALYZE for Bottlenecks",
      lang: "SQL",
      code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT u.name, o.total_inr
FROM users u
JOIN orders o ON o.user_id = u.id
WHERE o.status = 'PAID';

-- Watch out for:
-- 1) "Seq Scan" on a 10M-row table when filtering 0.1% of rows -> missing index
-- 2) "Rows Removed by Filter: 980000" -> non-selective index or bad predicate
-- 3) "Batches: 16" in Hash Join -> work_mem too small, spilling to disk`,
    },
    followUps: [
      {
        question: "Why might PostgreSQL ignore an index you created and run a Sequential Scan anyway?",
        answer: "When predicate selectivity is low (e.g., query fetches >10–15% of rows), fetching scattered heap pages via random I/O is slower than reading the table sequentially; or when the table is tiny, or wrapping the column in a function like LOWER(email) breaks index usage unless an expression index exists.",
      },
      {
        question: "What is an Index-Only Scan (Covering Index)?",
        answer: "When every column in SELECT and WHERE is present in the index itself (via composite columns or INCLUDE), the engine answers the query directly from index leaf pages without touching the main table heap.",
      },
    ],
  },
  "dbms:6": {
    underTheHood: [
      "Vertical scaling (bigger CPU/RAM) hits hardware and cost ceilings; horizontal scaling adds read replicas (for read throughput) and sharding (splitting rows across independent write masters for write throughput).",
      "CAP Theorem: during a Network Partition (P), a distributed data store must choose between Consistency (C: reject stale reads/writes) or Availability (A: serve possibly stale data).",
      "Choosing a shard key is permanent and critical: it must evenly spread writes (high cardinality, hash-distributed) while co-locating data frequently queried together to avoid scatter-gather cross-shard queries.",
    ],
    comparisonTable: {
      title: "SQL (RDBMS) vs. NoSQL Architectural Trade-Offs",
      headers: ["Dimension", "Relational (PostgreSQL / MySQL)", "NoSQL (MongoDB / DynamoDB / Redis)"],
      rows: [
        ["Schema", "Strict upfront schema + foreign keys", "Flexible / schema-on-read"],
        ["Transactions", "Full multi-table ACID natively", "Single-document atomic (multi-doc costly)"],
        ["Scaling Writes", "Vertical + complex manual sharding", "Built-in horizontal sharding / partitioning"],
        ["Ideal Use Cases", "Payments, bookings, ERP, relational reporting", "Caches, telemetry, catalogs, user sessions"],
      ],
    },
    codeOrTrace: {
      title: "Hash Sharding vs. Range Sharding Pitfall",
      lang: "TEXT",
      code: `BAD Shard Key: created_at (Range Sharding)
  Shard 1 [2024]: 0 writes/sec (cold)
  Shard 2 [2025]: 0 writes/sec (cold)
  Shard 3 [2026]: 100% of writes -> HOT SHARD MELTDOWN!

GOOD Shard Key: hash(tenant_id) % N (or Consistent Hashing Ring)
  Writes spread evenly across all shards AND all queries for one tenant
  stay inside a single shard (zero cross-shard joins).`,
    },
    followUps: [
      {
        question: "What is the biggest operational pain of horizontal sharding?",
        answer: "Cross-shard JOINs, distributed transactions (2PC latency), global secondary indexes, and resharding (rebalancing data without downtime when adding new shards).",
      },
      {
        question: "How do Read Replicas help before you ever need sharding?",
        answer: "Most web apps are 80–95% reads. Offloading SELECT traffic to asynchronous read replicas multiplies read capacity easily—though you must handle replication lag (e.g., read-your-own-writes routing to primary briefly after a write).",
      },
    ],
  },

  // ===================== OS (1..6) =====================
  "os:1": {
    underTheHood: [
      "A process is the OS unit of resource isolation: it has its own virtual address space (page table), file descriptor table, PID, and security credentials.",
      "A thread is the OS unit of CPU execution inside a process: sibling threads share Code, Data/Globals, Heap, and Open Files, but each thread MUST own its own Stack, Program Counter (PC), and CPU Register set.",
      "Process context switches are expensive because switching CR3 (page table base) flushes non-tagged TLB entries and destroys L1/L2 cache locality; switching threads of the same process keeps the address space and TLB intact.",
    ],
    comparisonTable: {
      title: "Process vs. Thread Memory & Isolation Matrix",
      headers: ["Attribute", "Process", "Thread (within same Process)"],
      rows: [
        ["Address Space & Heap", "Isolated (separate page table)", "Shared across sibling threads"],
        ["Stack & CPU Registers", "Private", "Private per thread"],
        ["Crash Blast Radius", "Contained to that process", "One segfault crashes entire process"],
        ["IPC / Communication", "Pipes, sockets, shared mem (syscall)", "Direct shared memory (needs mutex/atomics)"],
      ],
    },
    codeOrTrace: {
      title: "Process Virtual Memory Layout (Shared vs. Per-Thread)",
      lang: "TEXT",
      code: `+------------------------------------------+ High Address
|  Thread 1 Stack  |  Thread 2 Stack       | <- PRIVATE per thread
|        ↓         |        ↓              |
|                  ...                     |
|        ↑                                 |
|  Heap (malloc / new objects)             | <- SHARED (needs locks!)
|  BSS / Data (global & static variables)  | <- SHARED
|  Text (compiled machine instructions)    | <- SHARED (read-only)
+------------------------------------------+ Low Address`,
    },
    followUps: [
      {
        question: "What is the difference between a Zombie process and an Orphan process?",
        answer: "A Zombie has finished executing (terminated) but its exit status hasn't been reaped via wait() by its parent yet, so its PCB/PID slot remains in the process table. An Orphan is a still-running child whose parent died—it gets re-parented to init/systemd (PID 1).",
      },
      {
        question: "Why does Node.js / Go use event loops or goroutines instead of 100,000 OS threads?",
        answer: "Each OS thread reserves ~1–8 MB of stack virtual memory and requires kernel context switches. User-space goroutines start at ~2 KB and multiplex cleanly onto a small pool of OS threads (M:N scheduling).",
      },
    ],
  },
  "os:2": {
    underTheHood: [
      "A race condition occurs when two or more threads access shared mutable memory concurrently without synchronization and at least one access is a write (e.g., count++ is actually 3 CPU instructions: LOAD → ADD → STORE).",
      "A Mutex enforces strict mutual exclusion AND ownership: only the thread that locked it may unlock it, allowing the OS to apply Priority Inheritance if a high-priority thread blocks on it.",
      "A Counting Semaphore maintains an integer counter representing N available permits (producer-consumer buffers, connection pools) and supports signaling across different threads (no ownership).",
    ],
    comparisonTable: {
      title: "Mutex vs. Binary Semaphore vs. Spinlock",
      headers: ["Primitive", "Ownership?", "Waiting Behavior", "Best Use Case"],
      rows: [
        ["Mutex", "Yes (locker unlocks)", "Sleeps (yields CPU)", "Protecting critical sections (> microseconds)"],
        ["Counting Semaphore", "No (any thread signals)", "Sleeps when count == 0", "Bounding N resources / producer-consumer signaling"],
        ["Spinlock", "Yes", "Busy-waits in tight loop", "Tiny kernel critical sections on multi-core CPUs"],
      ],
    },
    codeOrTrace: {
      title: "Why count++ Breaks Without Atomics / Mutex",
      lang: "TEXT",
      code: `Initial shared count = 10

Thread A: LOAD R1, [count]   ; R1 = 10
  --- Context Switch ---
Thread B: LOAD R2, [count]   ; R2 = 10
Thread B: ADD  R2, 1         ; R2 = 11
Thread B: STORE [count], R2  ; count = 11
  --- Context Switch ---
Thread A: ADD  R1, 1         ; R1 = 11
Thread A: STORE [count], R1  ; count = 11  (LOST UPDATE! Expected 12)`,
    },
    followUps: [
      {
        question: "When is a Spinlock WORSE than a Mutex?",
        answer: "On a single-core CPU (the spinning thread hogs the CPU so the lock holder can't even run to release it!) or whenever the critical section performs I/O or holds the lock longer than a context switch.",
      },
      {
        question: "What is a Condition Variable and why must wait() always sit inside a while loop?",
        answer: "A condition variable lets a thread sleep until shared state changes (e.g., queue non-empty) while atomically releasing its mutex. It must sit inside a `while (!condition)` loop—never an `if`—to guard against spurious wakeups and another thread consuming the item first.",
      },
    ],
  },
  "os:3": {
    underTheHood: [
      "Coffman's 4 Necessary Conditions for Deadlock: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, and (4) Circular Wait. All four MUST hold simultaneously—breaking any ONE makes deadlock impossible.",
      "In real backend systems, breaking Circular Wait via a strict global lock ordering (e.g., always lock the lower account_id before the higher account_id in a bank transfer) is the cleanest zero-overhead prevention.",
      "Banker's Algorithm avoids unsafe states dynamically by checking whether a safe completion sequence exists, but requires knowing each process's maximum future resource demand upfront—rarely practical in general OSes.",
    ],
    comparisonTable: {
      title: "Deadlock vs. Livelock vs. Starvation",
      headers: ["Condition", "Thread State", "CPU Usage", "Classic Example"],
      rows: [
        ["Deadlock", "Blocked forever waiting on cycle", "0% (sleeping)", "T1 holds A waits B; T2 holds B waits A"],
        ["Livelock", "Active but repeating state changes", "High (burning CPU)", "Two threads politely back off & retry in lockstep"],
        ["Starvation", "Runnable but perpetually skipped", "0% for victim", "Strict priority scheduler starving low-priority task"],
      ],
    },
    codeOrTrace: {
      title: "Breaking Circular Wait in Bank Transfers (Deterministic Lock Ordering)",
      lang: "CPP",
      code: `void transfer(Account& from, Account& to, int amount) {
  // Always lock lower ID first -> breaks Circular Wait!
  Account* first  = (from.id < to.id) ? &from : &to;
  Account* second = (from.id < to.id) ? &to   : &from;

  std::lock_guard<std::mutex> lock1(first->mtx);
  std::lock_guard<std::mutex> lock2(second->mtx);
  from.balance -= amount;
  to.balance   += amount;
}`,
    },
    followUps: [
      {
        question: "Why do Linux and Windows largely ignore deadlock prevention at the OS level?",
        answer: "The Ostrich Algorithm: kernel-wide deadlock detection or Banker's Algorithm adds massive runtime overhead to every lock acquisition, whereas deadlocks in user programs are rarer and better caught via lock-ordering hygiene, timeouts, or lockdep tooling.",
      },
      {
        question: "How do you fix starvation in a priority scheduler?",
        answer: "Aging: gradually increase the effective priority of runnable threads the longer they wait in the ready queue so every thread is guaranteed CPU time eventually.",
      },
    ],
  },
  "os:4": {
    underTheHood: [
      "Virtual memory gives every process the illusion of a huge contiguous address space while mapping fixed-size pages (e.g., 4 KB) onto non-contiguous physical RAM frames, completely eliminating external fragmentation.",
      "Address translation uses the hardware MMU + TLB (Translation Lookaside Buffer, a tiny ultra-fast associative cache of recent VPN → PFN mappings). On a TLB miss, the hardware walks the multi-level page table (4 levels in x86-64).",
      "When a referenced page is not in RAM (Present bit = 0), a Page Fault traps into the OS, which loads the page from disk/swap and replaces a victim frame (LRU / Clock approximation). If total active working sets exceed RAM, the system spends all its time paging instead of executing → Thrashing.",
    ],
    comparisonTable: {
      title: "Page Replacement Policies",
      headers: ["Policy", "Evicts", "Anomaly / Note", "Hardware Reality"],
      rows: [
        ["FIFO", "Oldest loaded page", "Suffers Belady's Anomaly", "Simple queue, poor locality"],
        ["Optimal (Belady)", "Used farthest in future", "Theoretical lower bound", "Impossible in practice (needs future)"],
        ["LRU", "Least recently accessed", "No Belady's anomaly (stack algo)", "Exact LRU too slow per memory access"],
        ["Clock (Second Chance)", "Unreferenced bit == 0", "Practical LRU approximation", "Used in Linux/BSD kernels"],
      ],
    },
    codeOrTrace: {
      title: "Effective Access Time (EAT) with TLB & Page Fault Impact",
      lang: "TEXT",
      code: `Assume: TLB lookup = 1 ns, RAM access = 100 ns, TLB hit rate = 98%
  EAT (no page fault) = 0.98*(1 + 100) + 0.02*(1 + 100 + 100) = 103 ns

Now add just a 0.1% page fault rate (SSD fault = 100,000 ns):
  EAT = 0.999 * 103 + 0.001 * 100,000 = 202.9 ns (2x slower!)
-> Even tiny thrashing rates devastate application throughput.`,
    },
    followUps: [
      {
        question: "Why do modern 64-bit CPUs use Multi-Level Page Tables instead of a single flat array?",
        answer: "A flat table for a 48-bit virtual address space with 4 KB pages would have 2³⁶ entries (~512 GB per process!). Multi-level (radix) page tables allocate lower-level tables only for virtual address regions actually mapped by the process.",
      },
      {
        question: "What is Belady's Anomaly?",
        answer: "In FIFO page replacement, giving a process MORE physical RAM frames can counterintuitively cause MORE page faults on certain reference strings. Stack algorithms like LRU and Optimal are mathematically immune to it.",
      },
    ],
  },
  "os:5": {
    underTheHood: [
      "CPU schedulers optimize competing goals: Turnaround Time (completion - arrival), Waiting Time, Response Time (first CPU burst - arrival), Throughput, and Fairness.",
      "FCFS suffers from the Convoy Effect (short interactive I/O tasks stuck behind one massive CPU-bound job). SJF/SRTF minimizes average waiting time mathematically, but real OSes cannot see future burst lengths.",
      "Linux's CFS (Completely Fair Scheduler) / EEVDF tracks virtual runtime (`vruntime`) in a Red-Black Tree and always runs the task with the smallest vruntime, ensuring proportional fairness with O(log n) selection.",
    ],
    comparisonTable: {
      title: "CPU Scheduling Algorithms Comparison",
      headers: ["Algorithm", "Preemptive?", "Starvation?", "Strength / Weakness"],
      rows: [
        ["FCFS", "No", "No", "Simple, but severe Convoy Effect"],
        ["SJF / SRTF", "No / Yes", "Yes (long jobs)", "Optimal avg waiting time, needs burst prediction"],
        ["Round Robin (q)", "Yes", "No", "Great interactive response; sensitive to quantum q"],
        ["MLFQ", "Yes", "Mitigated by boost", "Adapts to I/O vs CPU-bound tasks automatically"],
      ],
    },
    codeOrTrace: {
      title: "MLFQ (Multilevel Feedback Queue) Intuition",
      lang: "TEXT",
      code: `Priority Queue 1 (High, q=4ms)  : Interactive / I/O-bound tasks finish before q expires
Priority Queue 2 (Med,  q=16ms) : Demoted if task consumes full quantum
Priority Queue 3 (Low,  q=64ms) : Heavy CPU batch jobs

Periodic Priority Boost (every S ms): Move all jobs back to Queue 1 -> prevents starvation!`,
    },
    followUps: [
      {
        question: "What happens during a full CPU context switch?",
        answer: "The kernel saves the outgoing thread's registers, program counter, and stack pointer into its PCB/TCB, switches page tables if changing processes, loads the incoming thread's saved state, and resumes execution—indirectly causing cold CPU caches and TLB misses.",
      },
      {
        question: "What is Priority Inversion?",
        answer: "When a high-priority thread waits on a mutex held by a low-priority thread that gets preempted by a medium-priority thread. Fixed via Priority Inheritance (temporarily raising the lock holder's priority).",
      },
    ],
  },
  "os:6": {
    underTheHood: [
      "Unix/Linux file systems separate human-readable names (stored in Directory Entries mapping `filename → inode_number`) from file metadata & data block pointers (stored inside the Inode: permissions, size, timestamps, link count, direct/indirect block pointers).",
      "Journaling file systems (ext4, NTFS, XFS) write metadata changes to a sequential Write-Ahead Journal before updating inodes and bitmaps, turning multi-minute fsck recovery after power loss into millisecond log replay.",
      "The OS Page Cache buffers disk reads and writes in unused RAM; `fsync()` forces dirty pages to physical storage for database durability.",
    ],
    comparisonTable: {
      title: "Hard Link vs. Symbolic (Soft) Link",
      headers: ["Property", "Hard Link", "Symbolic Link (Symlink)"],
      rows: [
        ["Inode Number", "Same inode as target", "Own separate inode storing path string"],
        ["If Original Deleted", "Data still accessible via link", "Breaks (dangling symlink)"],
        ["Cross File Systems?", "No (inode scoped to partition)", "Yes (stores path)"],
        ["Link to Directory?", "Disallowed (prevents cycles)", "Allowed"],
      ],
    },
    codeOrTrace: {
      title: "Inode Resolution Trace: Opening /var/log/app.log",
      lang: "TEXT",
      code: `1. Start at Root Inode (inode #2) -> read '/' directory data blocks
2. Find entry "var" -> inode #140 -> read directory -> find "log" -> inode #892
3. Read directory -> find "app.log" -> inode #45102 (permissions, size, block ptrs)
4. Kernel checks permissions, allocates Open File Table entry (offset=0), returns FD=3`,
    },
    followUps: [
      {
        question: "If you run `rm huge.log` while a server still has it open, why doesn't `df -h` show free disk space immediately?",
        answer: "`rm` only unlinks the directory entry and decrements the inode's hard-link count to 0. Because the running process still holds an open file descriptor referencing that inode, the kernel delays freeing the disk blocks until the process closes the FD or restarts.",
      },
      {
        question: "How does Copy-on-Write (CoW) make `fork()` fast?",
        answer: "Instead of copying every RAM page of a 4 GB parent process on `fork()`, the kernel points both parent and child page tables to the same physical pages marked read-only. Only when either process writes to a page does a page fault duplicate that single 4 KB page.",
      },
    ],
  },

  // ===================== CN (1..6) =====================
  "cn:1": {
    underTheHood: [
      "TCP provides reliable, ordered, byte-stream delivery over unreliable IP packets using sequence numbers, cumulative acknowledgments, checksums, and retransmission timers.",
      "The 3-way handshake (SYN → SYN-ACK → ACK) synchronizes random Initial Sequence Numbers (ISNs) in both directions and negotiates MSS and window scaling before application bytes start flowing.",
      "Connection teardown uses 4 steps (FIN → ACK, then FIN → ACK) because TCP is full-duplex—one side can finish sending while still receiving bytes (half-close). The active closer enters TIME_WAIT for 2×MSL (~60–120s) to absorb delayed duplicate packets and ensure its final ACK arrived.",
    ],
    comparisonTable: {
      title: "TCP vs. UDP Protocol Trade-Offs",
      headers: ["Dimension", "TCP", "UDP"],
      rows: [
        ["Connection Setup", "3-Way Handshake (1 RTT)", "Connectionless (0 RTT)"],
        ["Reliability & Order", "Guaranteed (ACK + retransmit)", "Best-effort (packets may drop/reorder)"],
        ["Header Overhead", "20–60 bytes", "8 bytes"],
        ["Best Use Cases", "HTTP/HTTPS, SQL DBs, SSH, Email", "DNS, Video/Voice calls, Gaming, QUIC (HTTP/3)"],
      ],
    },
    codeOrTrace: {
      title: "TCP 3-Way Handshake & 4-Way Teardown Packet Trace",
      lang: "TEXT",
      code: `Client                              Server
  | ---- SYN (seq=100) --------------> |  (SYN_SENT -> SYN_RCVD)
  | <--- SYN-ACK (seq=500, ack=101) -- |
  | ---- ACK (seq=101, ack=501) -----> |  (ESTABLISHED: Data flows)
  |                                    |
  | ---- FIN ------------------------> |  (Active closer -> FIN_WAIT_1)
  | <--- ACK ------------------------- |  (Half-closed: server can still send)
  | <--- FIN ------------------------- |  (Server done -> LAST_ACK)
  | ---- ACK ------------------------> |  (Client enters TIME_WAIT for 2*MSL)`,
    },
    followUps: [
      {
        question: "Why isn't a 2-way handshake sufficient for TCP?",
        answer: "In a 2-way handshake, a delayed duplicate SYN from an old session could open a ghost half-open connection on the server consuming resources, and the server wouldn't know whether the client actually received its initial sequence number.",
      },
      {
        question: "What is a SYN Flood attack and how do SYN Cookies mitigate it?",
        answer: "An attacker sends thousands of SYN packets with spoofed IPs without replying to SYN-ACKs, filling the server's SYN backlog queue. SYN Cookies encode connection state cryptographically inside the server's initial sequence number so no memory is allocated until the client returns the valid ACK.",
      },
    ],
  },
  "cn:2": {
    underTheHood: [
      "Flow Control protects the RECEIVER from buffer overflow via the Receiver Advertised Window (`rwnd`) carried in every TCP header.",
      "Congestion Control protects the SHARED NETWORK routers from congestion collapse via the sender-side Congestion Window (`cwnd`). Total unacknowledged bytes in flight are capped at `min(rwnd, cwnd)`.",
      "Classic TCP (Reno/CUBIC) ramps exponentially in Slow Start (`cwnd` doubles per RTT) until reaching `ssthresh`, switches to linear Congestion Avoidance (+1 MSS per RTT), and halves `cwnd` on 3 duplicate ACKs (Fast Recovery) or drops back to 1 MSS on a hard timeout.",
    ],
    comparisonTable: {
      title: "Flow Control vs. Congestion Control",
      headers: ["Aspect", "Flow Control", "Congestion Control"],
      rows: [
        ["Who It Protects", "Slow receiver's socket buffer", "Intermediate network routers & links"],
        ["State Variable", "rwnd (advertised in TCP header)", "cwnd (maintained locally by sender)"],
        ["Trigger Signal", "Receiver buffer filling up", "Packet loss (3 dup ACKs / timeout) or ECN / RTT rise"],
        ["Mechanism", "Sliding Window", "Slow Start, AIMD, Fast Retransmit, BBR/CUBIC"],
      ],
    },
    codeOrTrace: {
      title: "TCP Congestion Window (AIMD) Behavior",
      lang: "TEXT",
      code: `Effective Send Window = min(rwnd, cwnd)

1. Slow Start:          cwnd = 1 -> 2 -> 4 -> 8 -> 16 MSS (doubles per RTT)
2. Hit ssthresh (16):   Linear growth: 16 -> 17 -> 18 -> 19 MSS (AIMD Additive Increase)
3. 3 Duplicate ACKs:    Fast Retransmit! ssthresh = cwnd/2, cwnd = ssthresh (Multiplicative Decrease)
4. Hard RTO Timeout:    Severe congestion! ssthresh = cwnd/2, cwnd = 1 MSS (restart Slow Start)`,
    },
    followUps: [
      {
        question: "Why does TCP react less drastically to 3 Duplicate ACKs than to an RTO Timeout?",
        answer: "Receiving 3 duplicate ACKs proves packets are still reaching the receiver (only one packet dropped), so Fast Recovery halves `cwnd` and keeps flowing. An RTO timeout implies zero packets are getting through (severe congestion), forcing `cwnd` back to 1 MSS.",
      },
      {
        question: "How does Google's BBR differ from traditional loss-based TCP?",
        answer: "Loss-based TCP (Reno/CUBIC) keeps increasing rate until router buffers overflow and drop packets (causing bufferbloat latency). BBR models bottleneck bandwidth and minimum RTT directly to keep queues shallow and throughput high.",
      },
    ],
  },
  "cn:3": {
    underTheHood: [
      "DNS is a hierarchical, globally distributed key-value system mapping domain names to records (`A` IPv4, `AAAA` IPv6, `CNAME` alias, `MX` mail, `TXT` verification/SPF).",
      "Resolution walks from fastest/closest cache outward: Browser DNS Cache → OS Resolver (`/etc/hosts` + local cache) → ISP/Public Recursive Resolver (8.8.8.8 / 1.1.1.1) → Root Server (`.`) → TLD Server (`.in` / `.com`) → Authoritative Nameserver.",
      "Every DNS record carries a TTL (Time To Live) governing how long resolvers cache it—short TTLs (60s) allow fast failover during deployments, while long TTLs (3600s) reduce lookup latency and authoritative query load.",
    ],
    comparisonTable: {
      title: "Essential DNS Record Types",
      headers: ["Record", "Maps To", "Example", "Note"],
      rows: [
        ["A / AAAA", "IPv4 / IPv6 address", "interviewly.in → 76.76.21.21", "Leaf IP resolution"],
        ["CNAME", "Another domain name", "www.app.in → app.vercel-dns.com", "Cannot coexist at zone apex"],
        ["MX", "Mail server + priority", "10 aspmx.l.google.com", "Lower number = higher priority"],
        ["TXT", "Arbitrary text metadata", "SPF / DKIM / domain ownership", "Crucial for email security"],
      ],
    },
    codeOrTrace: {
      title: "Iterative Resolution Behind a Recursive DNS Resolver",
      lang: "TEXT",
      code: `Browser -> Recursive Resolver (1.1.1.1): "Where is api.interviewly.in?"
  1. Resolver -> Root NS:     "Ask .in TLD server at x.x.x.x"
  2. Resolver -> .in TLD NS:  "Ask Authoritative NS ns1.dns.com"
  3. Resolver -> ns1.dns.com: "A record = 76.76.21.21 (TTL = 300s)"
Resolver caches answer for 300s -> replies to Browser.`,
    },
    followUps: [
      {
        question: "When does DNS use TCP instead of UDP on port 53?",
        answer: "Standard small DNS queries use UDP for zero handshake latency, but DNS switches to TCP when the response exceeds the UDP size limit (512 bytes without EDNS0 / truncated `TC` flag) and for AXFR zone transfers between primary and secondary nameservers.",
      },
      {
        question: "Why should you lower DNS TTL 24 hours BEFORE migrating a server IP?",
        answer: "Resolvers worldwide cache the old IP for the previous TTL duration. Lowering TTL to 60 seconds in advance ensures old caches expire before the cutover, minimizing split-brain traffic during migration.",
      },
    ],
  },
  "cn:4": {
    underTheHood: [
      "HTTPS runs HTTP inside TLS (Transport Layer Security) to provide three guarantees: Confidentiality (symmetric encryption), Integrity (MAC/AEAD tags), and Authentication (X.509 certificate chain signed by a trusted Certificate Authority).",
      "Asymmetric cryptography (ECDHE/RSA) is slow, so TLS uses it ONLY during the handshake to authenticate the server and agree on a shared ephemeral session key (providing Forward Secrecy). All subsequent HTTP payloads use fast symmetric AES-GCM or ChaCha20-Poly1305.",
      "TLS 1.3 cuts handshake latency from 2-RTT (TLS 1.2) down to 1-RTT by sending key shares immediately in ClientHello and removes weak legacy ciphers.",
    ],
    comparisonTable: {
      title: "HTTP/1.1 vs. HTTP/2 vs. HTTP/3",
      headers: ["Version", "Transport", "Multiplexing", "Key Improvement"],
      rows: [
        ["HTTP/1.1", "TCP", "No (6 parallel conns/host)", "Persistent Keep-Alive connections"],
        ["HTTP/2", "TCP", "Yes (binary streams + HPACK)", "Fixes app-layer HOL blocking, header compression"],
        ["HTTP/3", "QUIC (UDP)", "Yes (independent streams)", "Fixes TCP transport HOL blocking + 0/1-RTT + mobile migration"],
      ],
    },
    codeOrTrace: {
      title: "TLS 1.3 1-RTT Handshake Flow",
      lang: "TEXT",
      code: `Client                                          Server
  | -- ClientHello (TLS 1.3 + ECDHE KeyShare) ---> |
  |                                                | (Derives shared secret)
  | <- ServerHello + KeyShare + {Cert + Finish} -- |
  | (Verifies CA chain + hostname, derives key)    |
  | -- {Finished} + Encrypted HTTP Request ------> | (Data flows in 1 RTT!)`,
    },
    followUps: [
      {
        question: "What is Perfect Forward Secrecy (PFS) and why does TLS 1.3 enforce ECDHE?",
        answer: "With Ephemeral Diffie-Hellman (ECDHE), each session generates fresh temporary keys that are discarded afterward. Even if an attacker records encrypted traffic today and steals the server's private certificate key years later, they still cannot decrypt past sessions.",
      },
      {
        question: "How does the browser verify that a server's TLS certificate isn't forged?",
        answer: "The browser checks the certificate's domain match (SAN), expiry date, revocation status, and walks its digital signature chain up to a pre-installed Root Certificate Authority (CA) in the OS/browser trust store.",
      },
    ],
  },
  "cn:5": {
    underTheHood: [
      "REST treats server state as named resources manipulated via standard HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and status codes (`200`, `201`, `400`, `401`, `403`, `404`, `429`, `500`), leveraging built-in HTTP caching and proxies.",
      "Idempotency matters critically for retries over flaky networks: `GET`, `PUT`, and `DELETE` are idempotent (retrying yields the same server state); `POST` is NOT idempotent unless guarded by an Idempotency-Key header.",
      "WebSockets start as an HTTP `Upgrade: websocket` handshake and stay open as a persistent bidirectional TCP channel; gRPC runs binary Protocol Buffers over HTTP/2 for typed streaming RPC between backend services.",
    ],
    comparisonTable: {
      title: "REST vs. WebSockets vs. gRPC",
      headers: ["Dimension", "REST (HTTP/JSON)", "WebSockets", "gRPC (HTTP/2 + Protobuf)"],
      rows: [
        ["Communication", "Request / Response", "Full-duplex persistent push", "Unary + Bidirectional Streaming"],
        ["Payload Format", "Text (JSON)", "Text / Binary frames", "Compact binary Protobuf"],
        ["Browser Native?", "Yes (fetch / caching)", "Yes (WebSocket API)", "Needs grpc-web proxy"],
        ["Best Fit", "Public APIs & CRUD web apps", "Live chat, collaborative UI, stock feeds", "High-throughput internal microservices"],
      ],
    },
    codeOrTrace: {
      title: "HTTP Idempotency & Status Code Hygiene",
      lang: "TEXT",
      code: `GET    /api/questions/42      -> Safe & Idempotent (200 OK / 404 Not Found)
PUT    /api/profile           -> Idempotent full replace (retry safe)
POST   /api/mocks             -> Non-idempotent (creates new session each call!)
PATCH  /api/admin/questions   -> Partial update (200 OK / 400 Bad Request)
DELETE /api/admin/questions   -> Idempotent delete (200/204; 403 if non-Admin)`,
    },
    followUps: [
      {
        question: "What is the exact difference between HTTP 401 Unauthorized and 403 Forbidden?",
        answer: "`401 Unauthorized` actually means *Unauthenticated* (missing, expired, or invalid credentials—go log in). `403 Forbidden` means *Authenticated but not allowed* (we know who you are, e.g., STUDENT, and you lack ADMIN permission).",
      },
      {
        question: "When would you choose Server-Sent Events (SSE) over WebSockets?",
        answer: "When updates only need to stream one-way from server to browser (e.g., streaming LLM tokens or live notifications). SSE works over plain HTTP with automatic reconnects and simpler load-balancer support.",
      },
    ],
  },
  "cn:6": {
    underTheHood: [
      "A Reverse Proxy sits in front of backend servers to hide internal topology, terminate TLS, compress responses, enforce rate limits, and distribute requests across healthy instances via health checks.",
      "L4 Load Balancers inspect only TCP/UDP headers (IP + Port)—ultra-fast millions of packets/sec, zero TLS decryption needed. L7 Load Balancers parse HTTP paths/headers/cookies so `/api/*` can route to API pods while `/static/*` hits object storage.",
      "CDNs (Cloudflare, CloudFront) place edge PoPs geographically close to users, serving cached static assets in 15–30 ms instead of traversing continents to the origin server.",
    ],
    comparisonTable: {
      title: "L4 vs. L7 Load Balancing",
      headers: ["Feature", "Layer 4 (Transport)", "Layer 7 (Application)"],
      rows: [
        ["Inspects", "IP address + TCP/UDP port", "HTTP URL, headers, cookies, method"],
        ["TLS Termination", "Passthrough (backend decrypts)", "Terminates TLS at load balancer"],
        ["Latency / CPU", "Ultra-low overhead", "Slightly higher CPU (HTTP parsing)"],
        ["Smart Routing", "No (connection-level only)", "Yes (/api vs /images, canary A/B, WAF)"],
      ],
    },
    codeOrTrace: {
      title: "Load-Balancing Algorithms & Consistent Hashing",
      lang: "TEXT",
      code: `Round Robin:        Simple equal rotation (fails if requests vary wildly in cost)
Least Connections:  Sends next request to server with fewest active requests (great for LLM APIs!)
Consistent Hashing: Hash servers & keys onto [0..2^32-1] ring with virtual nodes ->
                    Adding 1 server to N-node cache remaps only ~1/(N+1) keys!`,
    },
    followUps: [
      {
        question: "Why does stateless JWT authentication simplify horizontal scaling behind a load balancer?",
        answer: "Any backend replica can verify the signed JWT locally using `JWT_SECRET` without hitting a central session store or needing sticky sessions—so traffic can freely shift across servers.",
      },
      {
        question: "What is the difference between a Forward Proxy and a Reverse Proxy?",
        answer: "A Forward Proxy acts on behalf of *clients* (hiding client IPs, corporate filtering, VPNs). A Reverse Proxy acts on behalf of *servers* (load balancing, TLS termination, WAF, caching).",
      },
    ],
  },
};
