import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeWeightedTotal, computeSessionSummary } from "../src/lib/scoring";
import { REAL_QUESTION_BANK } from "./questions-bank";

const prisma = new PrismaClient();

const SUBJECTS = [
  {
    slug: "dbms",
    name: "DBMS",
    description: "Normalization, B+ Trees, Indexing, ACID transactions, Isolation levels, and Locking.",
    orderIndex: 1,
    topics: [
      {
        title: "Normalization (1NF–BCNF)",
        summary: "Normalization decomposes tables to eliminate update, insertion, and deletion anomalies by enforcing functional dependency rules up to BCNF.",
        workedExample: "Splitting Orders(order_id, student_id, student_email) into Orders(order_id, student_id) and Students(student_id, student_email) removes transitive dependency (3NF).",
        commonMistake: "Saying 3NF and BCNF are identical—BCNF requires every non-trivial determinant to be a superkey, which matters when candidate keys overlap.",
      },
      {
        title: "B+ Trees & Indexing",
        summary: "B+ Trees store keys in internal nodes for high fan-out and keep all data pointers in sequentially linked leaf nodes, making both point and range queries fast on disk.",
        workedExample: "For SELECT * FROM employees WHERE salary BETWEEN 50000 AND 80000, the engine traverses 3–4 internal pages in O(log n) and scans linked leaf pages sequentially.",
        commonMistake: "Claiming hash indexes are always faster—hash indexes only accelerate exact equality (=) and cannot answer range (<, >, BETWEEN) or prefix queries.",
      },
      {
        title: "ACID & Isolation Levels",
        summary: "Isolation levels control which concurrent read anomalies a transaction can observe: Dirty Reads, Non-Repeatable Reads, and Phantom Reads.",
        workedExample: "T1 runs SELECT COUNT(*) FROM seats WHERE status = 'FREE' (returns 4). T2 inserts a FREE row and commits. Under Read Committed, T1 re-running sees 5 (phantom read).",
        commonMistake: "Confusing Non-Repeatable Read (an existing row's value changes) with Phantom Read (a new row matching the WHERE predicate appears or disappears).",
      },
      {
        title: "Concurrency & 2PL Locking",
        summary: "Two-Phase Locking (2PL) ensures conflict serializability by separating lock acquisition (growing phase) from lock release (shrinking phase). Strict 2PL holds exclusive locks until commit so no other transaction reads uncommitted changes.",
        workedExample: "Strict 2PL holds all exclusive (X) locks until COMMIT or ROLLBACK, preventing cascading aborts if a transaction fails midway.",
        commonMistake: "Forgetting that 2PL guarantees serializability but does NOT prevent deadlocks—databases still need wait-for graph detection or lock timeouts.",
      },
      {
        title: "Joins & Query Execution Plans",
        summary: "Relational engines execute joins using Nested Loop Join (best for small outer sets with indexed inner lookups), Hash Join (best for large unsorted equality joins), or Sort-Merge Join (best when inputs are already sorted or range-filtered). EXPLAIN ANALYZE reveals actual row counts, scan choices, and spill-to-disk bottlenecks.",
        workedExample: "Joining 100k Orders with 50k Users on user_id without an index typically triggers a Hash Join in O(M + N) memory; adding a composite covering index on (user_id, created_at) can turn lookups into an Index-Only Scan.",
        commonMistake: "Assuming adding an index always speeds up SELECT queries—low-selectivity columns (like boolean flags) cause random I/O that is slower than a Sequential Scan, and every extra index slows down INSERT/UPDATE/DELETE.",
      },
      {
        title: "SQL vs NoSQL & Sharding Trade-offs",
        summary: "Relational databases prioritize strong ACID guarantees, expressive joins, and strict schemas, whereas NoSQL stores (document, key-value, wide-column) trade multi-row joins for horizontal sharding, flexible schemas, and high write throughput. Horizontal sharding partitions rows across nodes using a shard key, introducing cross-shard join and resharding complexity.",
        workedExample: "An e-commerce ledger uses PostgreSQL for atomic payment transactions, while high-volume product catalog views or session caches use Redis/MongoDB keyed by user_id or item_id.",
        commonMistake: "Choosing a monotonically increasing timestamp as a shard key—all new writes hit a single hot shard instead of distributing evenly across the cluster.",
      },
    ],
  },
  {
    slug: "os",
    name: "Operating Systems",
    description: "Processes vs Threads, CPU Scheduling, Mutex & Semaphores, Deadlocks, Paging, Virtual Memory, and File Systems.",
    orderIndex: 2,
    topics: [
      {
        title: "Processes vs Threads",
        summary: "A process owns an isolated virtual address space and OS resources, while threads within a process share heap/code/open files and maintain separate stacks and registers.",
        workedExample: "Context switching between threads of the same process avoids flushing the TLB and page table base register (CR3), making it faster than switching processes.",
        commonMistake: "Claiming threads share the stack—each thread MUST have its own stack for local variables and function call frames.",
      },
      {
        title: "Mutex, Semaphores & Race Conditions",
        summary: "Synchronization primitives enforce mutual exclusion and ordering across critical sections so concurrent memory updates never corrupt shared state.",
        workedExample: "A counting semaphore initialized to N bounds a connection pool to N concurrent borrowers, while a mutex protects the pool's internal free-list.",
        commonMistake: "Using a binary semaphore interchangeably with a mutex—a mutex enforces ownership (only the locking thread can unlock it) and supports priority inheritance.",
      },
      {
        title: "Deadlocks & Coffman Conditions",
        summary: "Deadlock requires four simultaneous conditions: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
        workedExample: "Enforcing a global lock order (always acquire Lock A before Lock B) breaks Circular Wait cleanly in production backend code.",
        commonMistake: "Confusing deadlock (threads blocked forever waiting on each other) with starvation (a runnable thread is perpetually denied CPU or locks by scheduling policy).",
      },
      {
        title: "Virtual Memory, Paging & Thrashing",
        summary: "Virtual memory maps process pages to physical RAM frames via page tables and TLB; thrashing occurs when total active working sets exceed RAM, causing continuous page faults.",
        workedExample: "Under the working-set model over window Δ, if ΣWSS > available physical frames, the OS suspends a process to restore CPU utilization.",
        commonMistake: "Thinking adding more processes always increases CPU throughput—past the RAM threshold, multiprogramming triggers thrashing and collapses throughput.",
      },
      {
        title: "CPU Scheduling & Context Switching",
        summary: "CPU schedulers balance throughput, turnaround time, response time, and fairness. Preemptive policies like Round Robin and Multilevel Feedback Queues (MLFQ) keep interactive tasks responsive while avoiding convoy effects seen in FCFS.",
        workedExample: "In Round Robin with quantum q = 4 ms, short I/O-bound tasks get fast response time, whereas setting q too small (e.g., 0.1 ms) wastes CPU cycles on context-switch overhead.",
        commonMistake: "Saying Shortest Job First (SJF) is directly implementable in general-purpose OSes—future CPU burst lengths are unknown, so OSes approximate them via exponential averaging or MLFQ heuristics.",
      },
      {
        title: "File Systems, Inodes & Journaling",
        summary: "POSIX file systems decouple filenames (directory entries) from file metadata and block pointers stored in inodes. Journaling writes metadata updates to a write-ahead log before modifying disk structures, allowing fast crash recovery.",
        workedExample: "A hard link creates another directory entry pointing to the same inode number (incrementing link count), whereas a symbolic link is a separate inode storing a target path string.",
        commonMistake: "Thinking deleting a file immediately frees disk space while a process still holds an open file descriptor—the kernel reclaims blocks only when both link count and open FD count hit zero.",
      },
    ],
  },
  {
    slug: "cn",
    name: "Computer Networks",
    description: "OSI vs TCP/IP, TCP Handshake & Congestion Control, HTTP/HTTPS & TLS, DNS, REST/WebSockets, and Load Balancing.",
    orderIndex: 3,
    topics: [
      {
        title: "TCP 3-Way Handshake & Teardown",
        summary: "TCP establishes reliable full-duplex connections via SYN → SYN-ACK → ACK to synchronize initial sequence numbers, and closes cleanly via a 4-way FIN/ACK teardown.",
        workedExample: "Client sends SYN (seq=x), server replies SYN-ACK (seq=y, ack=x+1), client sends ACK (ack=y+1) before application bytes flow.",
        commonMistake: "Forgetting why TIME_WAIT exists (2×MSL): it ensures delayed duplicate packets from the old connection don't corrupt a new connection on the same port pair.",
      },
      {
        title: "TCP Flow vs Congestion Control",
        summary: "Flow control (sliding receiver window rwnd) protects a slow receiver from overflow; congestion control (cwnd, slow start, AIMD) protects the shared network from collapse.",
        workedExample: "Sender limits in-flight bytes to min(rwnd, cwnd). On packet loss, TCP Reno halves cwnd and enters congestion avoidance.",
        commonMistake: "Conflating flow control and congestion control—flow control is end-to-end (receiver buffer), whereas congestion control reacts to router queue drops across the network.",
      },
      {
        title: "DNS Resolution & Caching",
        summary: "DNS translates domain names to IP addresses via browser cache, OS resolver, recursive resolver, root, TLD, and authoritative nameservers governed by TTL.",
        workedExample: "Looking up api.example.in queries the recursive resolver → .in TLD → authoritative NS, then caches the A/AAAA record for its TTL (e.g., 300s).",
        commonMistake: "Saying DNS only uses UDP—DNS uses UDP port 53 for small queries, but falls back to TCP for responses >512 bytes (without EDNS) and zone transfers.",
      },
      {
        title: "HTTP/HTTPS & TLS Handshake",
        summary: "HTTPS wraps HTTP inside TLS to guarantee confidentiality, integrity, and server authentication using asymmetric key exchange followed by symmetric session encryption.",
        workedExample: "In TLS 1.3, client and server complete ECDHE key exchange and certificate verification in 1-RTT, then encrypt HTTP payloads with AES-GCM.",
        commonMistake: "Claiming HTTPS encrypts all traffic with RSA—asymmetric crypto is only used during the handshake; bulk data uses fast symmetric encryption.",
      },
      {
        title: "REST, WebSockets & gRPC Trade-offs",
        summary: "REST over HTTP/1.1–2 excels for cacheable stateless CRUD APIs; WebSockets upgrade a single TCP connection to full-duplex low-latency messaging; gRPC uses HTTP/2 multiplexing and binary Protocol Buffers for high-throughput microservice RPC.",
        workedExample: "Use REST for public resource APIs, WebSockets for real-time collaborative editing or live chat, and gRPC for internal service-to-service calls needing strict typed contracts.",
        commonMistake: "Treating POST and PUT as interchangeable—PUT is idempotent (repeating the exact request produces the same state), whereas POST is non-idempotent and may create duplicate records.",
      },
      {
        title: "Load Balancing, Reverse Proxies & CDNs",
        summary: "L4 load balancers route TCP/UDP packets by IP/port with minimal overhead, while L7 reverse proxies (Nginx/Envoy) inspect HTTP headers, terminate TLS, and route by URL path. CDNs cache static and edge content geographically close to users to slash RTT.",
        workedExample: "Using Least Connections at an L7 proxy prevents slow AI inference requests from piling onto one backend instance while other replicas sit idle.",
        commonMistake: "Storing in-memory user sessions on a single web server behind a round-robin load balancer without sticky sessions or a shared store/stateless JWT—subsequent requests randomly log the user out.",
      },
    ],
  },
  {
    slug: "oops",
    name: "Object-Oriented Programming",
    description: "Encapsulation, Inheritance vs Composition, Runtime Polymorphism, SOLID Principles, Design Patterns, and Memory/GC.",
    orderIndex: 4,
    topics: [
      {
        title: "Encapsulation vs Abstraction",
        summary: "Encapsulation bundles state with methods and restricts direct access (private fields + invariants); abstraction exposes only essential behavior while hiding implementation details.",
        workedExample: "A BankAccount class hides balance behind private state (encapsulation) and exposes a PaymentGateway interface (abstraction) independent of UPI or Card internals.",
        commonMistake: "Treating getters/setters on every field as true encapsulation—encapsulation means enforcing domain invariants, not exposing raw mutation.",
      },
      {
        title: "Runtime Polymorphism & vtables",
        summary: "Dynamic dispatch resolves overridden virtual methods at runtime based on the actual object type rather than the base pointer/reference type.",
        workedExample: "In C++, each class with virtual methods has a vtable; each object stores a hidden vptr so basePtr->draw() invokes Circle::draw() at runtime.",
        commonMistake: "Confusing method overloading (compile-time polymorphism based on signature) with method overriding (runtime polymorphism across inheritance).",
      },
      {
        title: "Inheritance vs Composition",
        summary: "Composition builds complex behavior by combining small collaborator objects ('has-a'), avoiding fragile base-class coupling caused by deep inheritance hierarchies ('is-a').",
        workedExample: "Instead of inheriting FlyingDuck and RubberDuck from Duck, inject a FlyBehavior strategy object so behavior can change cleanly without breaking subclasses.",
        commonMistake: "Using inheritance just to reuse helper code—if B is not strictly substitutable for A (LSP), prefer composition.",
      },
      {
        title: "SOLID Principles in Practice",
        summary: "SRP, OCP, LSP, ISP, and DIP keep object-oriented codebases modular, testable, and resilient to requirement changes.",
        workedExample: "Dependency Inversion (DIP): ScoreService depends on an LLMProvider interface rather than DeepSeekClient directly, enabling deterministic mock testing.",
        commonMistake: "Reciting acronyms without concrete examples—interviewers almost always follow up asking how you applied one principle in your own project.",
      },
      {
        title: "Core Design Patterns (Factory, Strategy, Observer)",
        summary: "Design patterns solve recurring architectural problems without over-engineering: Factory centralizes object creation, Strategy swaps algorithms behind a common interface, and Observer decouples event publishers from subscribers.",
        workedExample: "In a notification system, an OrderPlaced event notifies EmailService and AnalyticsService via Observer, while Strategy lets you swap SMS vs Push delivery providers at runtime.",
        commonMistake: "Overusing Singleton everywhere—global mutable Singletons hide dependencies, create race conditions in multithreaded code, and make unit testing difficult.",
      },
      {
        title: "Memory Management, RAII & Garbage Collection",
        summary: "C++ uses deterministic destructors and RAII (smart pointers like unique_ptr/shared_ptr) to tie resource lifetimes to scope, whereas Java/JS runtimes use tracing garbage collectors (mark-and-sweep / generational GC) that reclaim unreachable heap objects automatically.",
        workedExample: "In C++, std::lock_guard acquires a mutex in its constructor and releases it in its destructor even if an exception is thrown; in Java, circular references between unreachable objects are still collected by mark-and-sweep GC.",
        commonMistake: "Assuming garbage-collected languages cannot leak memory—forgetting to remove event listeners, timers, or unbounded static caches keeps objects reachable and causes OOM crashes.",
      },
    ],
  },
  {
    slug: "dsa",
    name: "DSA (Conceptual)",
    description: "Hash Tables, Trees & Heaps, Graph Traversals, Dynamic Programming, Tries, and Time/Space Trade-offs (verbal).",
    orderIndex: 5,
    topics: [
      {
        title: "Hash Tables & Collision Resolution",
        summary: "Hash maps achieve O(1) average lookup by mapping keys to bucket indices; collisions are resolved via separate chaining or open addressing (linear/quadratic probing).",
        workedExample: "When load factor exceeds 0.75, the table resizes (2× capacity) and rehashes keys, keeping amortized insertion O(1).",
        commonMistake: "Saying HashMap lookup is always O(1)—adversarial hash collisions degrade lookup to O(n) (or O(log n) in Java 8+ treeified buckets).",
      },
      {
        title: "Heaps & Priority Queues",
        summary: "A binary heap is a complete binary tree stored in an array that guarantees O(1) min/max peek and O(log n) push/pop, ideal for top-K and Dijkstra's algorithm.",
        workedExample: "Finding the top K scores out of N attempts uses a min-heap of size K in O(N log K) time and O(K) space—better than sorting in O(N log N).",
        commonMistake: "Claiming building a heap from an unsorted array takes O(N log N)—bottom-up Floyd's heapify runs in O(N) time.",
      },
      {
        title: "BFS vs DFS & Shortest Paths",
        summary: "BFS explores level-by-level using a queue (shortest path in unweighted graphs); DFS explores deep using a stack/recursion (cycle detection, topological sort).",
        workedExample: "Use BFS for minimum hops in an unweighted network, Dijkstra (min-heap) for non-negative edge weights, and Bellman-Ford when negative weights exist.",
        commonMistake: "Applying Dijkstra on graphs with negative edge weights—once a node is popped as settled, Dijkstra won't revisit it if a negative path lowers its distance later.",
      },
      {
        title: "Dynamic Programming Fundamentals",
        summary: "DP solves optimization problems exhibiting optimal substructure and overlapping subproblems by caching results via top-down memoization or bottom-up tabulation.",
        workedExample: "0/1 Knapsack reduces exponential O(2^n) recursion to O(n·W) time by storing best value for (itemIndex, remainingWeight).",
        commonMistake: "Confusing Greedy with DP—Greedy makes a locally optimal choice without reconsidering, which fails on general coin-change denominations where DP succeeds.",
      },
      {
        title: "Balanced BSTs, Tries & Prefix Search",
        summary: "Self-balancing BSTs (AVL, Red-Black trees) guarantee O(log n) search, insert, delete, and ordered traversal, while Tries store strings character-by-character for O(L) prefix lookups independent of total dictionary size.",
        workedExample: "Autocomplete engines use a Trie (or compressed Radix Tree) to fetch all words starting with 'inter' in O(L + K) time, whereas a hash table would have to scan every key.",
        commonMistake: "Forgetting Trie memory overhead—a naive 26-pointer array per node wastes huge RAM on sparse strings; production systems use hash-map children or compressed Radix Trees.",
      },
      {
        title: "Amortized Complexity & Space-Time Trade-offs",
        summary: "Amortized analysis averages occasional expensive operations (like dynamic array doubling) over a sequence of cheap operations. Many classic optimizations trade O(n) auxiliary space (hashing, prefix sums, monotonic stacks) to cut O(n²) loops down to O(n).",
        workedExample: "Appending to a C++ std::vector or JS Array doubles capacity on overflow; copying n elements happens only at powers of 2, so total copies over n pushes is < 2n → O(1) amortized push.",
        commonMistake: "Confusing amortized O(1) with worst-case O(1)—a single resize push still takes O(n) latency, which matters in real-time or low-latency trading systems.",
      },
    ],
  },
  {
    slug: "frontend",
    name: "Frontend",
    description: "JS Event Loop, Closures, DOM & Browser Rendering, React Reconciliation, Hooks, Caching, and Web Security.",
    orderIndex: 6,
    topics: [
      {
        title: "JS Event Loop: Microtasks vs Macrotasks",
        summary: "JavaScript runs on a single call stack; after each macrotask (setTimeout, I/O), the runtime drains the entire microtask queue (Promise.then, queueMicrotask) before painting.",
        workedExample: "Promise.resolve().then(A) always runs before setTimeout(B, 0) even with 0ms delay, because microtasks flush before the next macrotask.",
        commonMistake: "Saying setTimeout(fn, 0) runs immediately—it waits for the call stack AND all queued microtasks to clear first.",
      },
      {
        title: "Closures & Lexical Scope",
        summary: "A closure occurs when an inner function retains live references to variables from its enclosing lexical scope even after the outer function has returned.",
        workedExample: "A debounce(fn, delay) utility keeps timerId inside a closure so rapid keystrokes cancel previous timers without polluting global scope.",
        commonMistake: "Thinking closures copy values at creation time—closures capture variable bindings, which is why var in a for-loop prints the final value unless let is used.",
      },
      {
        title: "React Reconciliation & Keys",
        summary: "React diffs virtual DOM trees in O(n) by assuming different element types produce different trees and matching list items via stable key props.",
        workedExample: "Using item.id as key preserves component state when a list is sorted or filtered; using array index causes stale input state to shift onto the wrong row.",
        commonMistake: "Claiming Virtual DOM is always faster than direct DOM updates—its value is declarative predictability and batched minimal DOM mutations.",
      },
      {
        title: "Browser Rendering Pipeline & Reflow",
        summary: "Browsers parse HTML/CSS into DOM + CSSOM → Render Tree → Layout (Reflow) → Paint → Composite. Layout-triggering CSS changes are far costlier than GPU-composited transforms.",
        workedExample: "Animating transform: translateX() runs on the compositor thread without triggering Layout or Paint, whereas animating left/width forces full Reflow.",
        commonMistake: "Reading offsetHeight right after mutating style inside a loop—this forces synchronous layout thrashing on every iteration.",
      },
      {
        title: "Web Security: XSS, CSRF & CORS",
        summary: "XSS injects malicious scripts into trusted pages (mitigated via escaping/CSP and HttpOnly cookies); CSRF tricks an authenticated browser into sending forged state-changing requests (mitigated via SameSite cookies and CSRF tokens); CORS is a browser-enforced origin policy controlled by server headers.",
        workedExample: "Storing session JWTs in HttpOnly + SameSite=Lax cookies prevents JavaScript (XSS) from stealing tokens via document.cookie and blocks cross-site form POSTs (CSRF).",
        commonMistake: "Storing auth tokens in localStorage for convenience—any third-party script or XSS vulnerability can read localStorage instantly and exfiltrate the session.",
      },
      {
        title: "Web Performance, Caching & Core Web Vitals",
        summary: "Core Web Vitals measure perceived speed: LCP (Largest Contentful Paint), INP (Interaction to Next Paint), and CLS (Cumulative Layout Shift). HTTP Cache-Control headers (immutable hashed assets + ETag/stale-while-revalidate) and code-splitting prevent bloated initial bundles.",
        workedExample: "Setting explicit width/height on images eliminates CLS layout jumps, while dynamic import() defers heavy admin charts until the user opens that route.",
        commonMistake: "Caching index.html with max-age=31536000—users stay stuck on old JS chunk references after a new deploy; cache immutable hashed assets forever, but revalidate HTML.",
      },
    ],
  },
  {
    slug: "lld",
    name: "System Design (LLD)",
    description: "Clean Domain Modeling, Strategy & State Machines, Concurrency-Safe Booking, Rate Limiters, Ledgers & Event Buses.",
    orderIndex: 7,
    topics: [
      {
        title: "Domain Modeling, Entities & Extensible Interfaces",
        summary: "Strong LLD separates persistent Entities from immutable Value Objects (like Money in integer paise), isolates changing policies behind small interfaces, and wires collaborators via Dependency Injection.",
        workedExample: "Injecting a PricingStrategy interface into CheckoutService lets you add festival or member discounts in one new class without editing checkout code.",
        commonMistake: "Building a 600-line God Service or a 4-level inheritance hierarchy instead of composing small, cohesive interfaces.",
      },
      {
        title: "Parking Lot & Elevator Dispatch (Strategy + State)",
        summary: "Machine-coding classics model finite lifecycles with State transitions and swappable allocation/pricing policies with Strategy so adding new vehicle types or dispatch rules avoids giant if/else chains.",
        workedExample: "Maintaining a min-heap of free spot distances per entry gate gives O(log S) nearest-spot allocation and clean multi-gate scaling.",
        commonMistake: "Ignoring concurrency when two cars arrive at different gates for the final free spot—spot allocation must be atomic.",
      },
      {
        title: "Concurrency-Safe Ticket Booking & Inventory Hold",
        summary: "Two-phase seat holds (AVAILABLE → HELD with TTL → BOOKED) protect checkout latency from holding DB locks, while optimistic CAS versioning or sorted pessimistic row locks prevent double-booking.",
        workedExample: "Sorting requested seatIds before SELECT ... FOR UPDATE guarantees identical lock order across concurrent users, eliminating circular-wait deadlocks.",
        commonMistake: "Reading seat availability outside a transaction and updating later (Check-Then-Act race), or locking seats in arbitrary user-clicked order.",
      },
      {
        title: "Rate Limiter & Thread-Safe LRU / TTL Cache",
        summary: "An O(1) LRU Cache pairs a HashMap with a sentinel-bounded Doubly Linked List, while a lazy-refill Token Bucket enforces smooth API rate limits in O(1) memory per key without background timers.",
        workedExample: "Computing refilled tokens on demand using monotonic elapsed time avoids spawning per-client timers and survives burst traffic cleanly.",
        commonMistake: "Using wall-clock Date.now() (which can jump on NTP sync) or letting client keys grow unbounded without LRU eviction or active TTL sampling.",
      },
      {
        title: "Splitwise / Ledger & Idempotent State Machines",
        summary: "Financial LLD models money in exact integer minor units (paise/cents), records append-only double-entry ledger rows for auditability, and guards every write endpoint with an Idempotency-Key.",
        workedExample: "Splitting ₹100 (10000 paise) across 3 people assigns 3334, 3333, and 3333 paise so the exact sum invariant always holds with zero float drift.",
        commonMistake: "Using IEEE-754 floats for currency math or mutating user balance rows directly without an audit ledger or retry idempotency.",
      },
      {
        title: "Notification Dispatcher, Event Bus & Retry / DLQ",
        summary: "Event-driven LLD decouples core workflows from slow external gateways using an internal Event Bus, pluggable Channel strategies (Email/SMS/Push), exponential backoff with full jitter, and a Dead-Letter Queue.",
        workedExample: "Wrapping channel.send() with bounded retries + randomized jitter prevents 5,000 failed SMS jobs from hammering a recovering gateway in lockstep.",
        commonMistake: "Calling SMTP/SMS synchronously inside an order transaction or retrying indefinitely without jitter, deduplication keys, or DLQ isolation.",
      },
    ],
  },
];

async function main() {
  console.log("Seeding Interviewly database (7 subjects incl. LLD, 42 topics, 110 questions, users, sample history & blind study)...");

  // 1. Seed Users
  const passwordHash = await bcrypt.hash("password123", 10);

  const aarav = await prisma.user.upsert({
    where: { email: "aarav.sharma@college.edu.in" },
    update: {},
    create: {
      name: "Aarav Sharma, CSE '27",
      email: "aarav.sharma@college.edu.in",
      passwordHash,
      role: "STUDENT",
      resumeText:
        "B.Tech Computer Science (2023–2027), CGPA 8.6. Built CampusHire (Node.js, PostgreSQL with B-Tree indexing, React). Completed OS lab project on multi-threaded thread pools in C++.",
    },
  });

  const ananya = await prisma.user.upsert({
    where: { email: "ananya.nair@college.edu.in" },
    update: {},
    create: {
      name: "Ananya Nair, IT '27",
      email: "ananya.nair@college.edu.in",
      passwordHash,
      role: "STUDENT",
      resumeText: "B.Tech IT '27. Built a RESTful library tracker in Express + SQLite and React.",
    },
  });

  const meera = await prisma.user.upsert({
    where: { email: "meera.iyer@college.edu.in" },
    update: {},
    create: {
      name: "Dr. Meera Iyer",
      email: "meera.iyer@college.edu.in",
      passwordHash,
      role: "ADMIN",
      resumeText: "",
    },
  });

  const vikram = await prisma.user.upsert({
    where: { email: "v.deshmukh@college.edu.in" },
    update: {},
    create: {
      name: "Prof. Vikram Deshmukh",
      email: "v.deshmukh@college.edu.in",
      passwordHash,
      role: "RATER",
      resumeText: "",
    },
  });

  // 2. Seed Subjects, Topics, and Questions
  const subjectMap: Record<string, { id: string; topicIds: string[] }> = {};

  for (const s of SUBJECTS) {
    const subj = await prisma.subject.upsert({
      where: { slug: s.slug },
      update: { name: s.name, description: s.description, orderIndex: s.orderIndex },
      create: { slug: s.slug, name: s.name, description: s.description, orderIndex: s.orderIndex },
    });

    const topicIds: string[] = [];
    for (let idx = 0; idx < s.topics.length; idx++) {
      const t = s.topics[idx];
      const topic = await prisma.topic.upsert({
        where: { subjectId_orderIndex: { subjectId: subj.id, orderIndex: idx + 1 } },
        update: {
          title: t.title,
          summary: t.summary,
          workedExample: t.workedExample,
          commonMistake: t.commonMistake,
        },
        create: {
          subjectId: subj.id,
          orderIndex: idx + 1,
          title: t.title,
          summary: t.summary,
          workedExample: t.workedExample,
          commonMistake: t.commonMistake,
        },
      });
      topicIds.push(topic.id);
    }
    subjectMap[s.slug] = { id: subj.id, topicIds };
  }

  // Seed 60 hand-crafted, interview-grade technical questions (10 per subject)
  const existingQuestionCount = await prisma.question.count();
  if (existingQuestionCount === 0) {
    for (const q of REAL_QUESTION_BANK) {
      const sInfo = subjectMap[q.subjectSlug];
      if (!sInfo) continue;
      const topicId = sInfo.topicIds[q.topicOrder - 1] ?? null;
      await prisma.question.create({
        data: {
          subjectId: sInfo.id,
          topicId,
          difficulty: q.difficulty,
          prompt: q.prompt,
          modelAnswer: q.modelAnswer,
          keyPointsJson: JSON.stringify(q.keyPoints),
          isPracticeEligible: true,
        },
      });
    }
  }

  // Mark 2 DBMS topics as completed for Aarav so Continue Learning looks realistic
  for (const tid of subjectMap["dbms"].topicIds.slice(0, 2)) {
    await prisma.topicProgress.upsert({
      where: { userId_topicId: { userId: aarav.id, topicId: tid } },
      update: { completed: true },
      create: { userId: aarav.id, topicId: tid, completed: true },
    });
  }

  // 3. Seed 5 Sample Historical Mock Sessions for Aarav (scores: 58, 64, 71, 75, 79)
  const existingSessions = await prisma.mockSession.count({ where: { userId: aarav.id } });
  if (existingSessions === 0) {
    const historySpecs = [
      { slug: "os", daysAgo: 14, dur: 10, diff: "EASY", scores: { correctness: 3, depth: 2, relevance: 4, clarity: 3 } }, // 24+10+16+9 = 59 -> let's use 3,2,3,4 = 24+10+12+12 = 58!
      { slug: "frontend", daysAgo: 11, dur: 15, diff: "MEDIUM", scores: { correctness: 3, depth: 3, relevance: 4, clarity: 3 } }, // 24+15+16+9 = 64!
      { slug: "cn", daysAgo: 8, dur: 15, diff: "MEDIUM", scores: { correctness: 4, depth: 2, relevance: 4, clarity: 4 } }, // 32+10+16+12 = 70 -> 4,3,3,4 = 32+15+12+12 = 71!
      { slug: "os", daysAgo: 4, dur: 15, diff: "MEDIUM", scores: { correctness: 4, depth: 3, relevance: 4, clarity: 4 } }, // 32+15+16+12 = 75!
      { slug: "dbms", daysAgo: 1, dur: 15, diff: "MEDIUM", scores: { correctness: 4, depth: 3, relevance: 5, clarity: 4 } }, // 32+15+20+12 = 79!
    ];
    historySpecs[0].scores = { correctness: 3, depth: 2, relevance: 3, clarity: 4 }; // 58
    historySpecs[2].scores = { correctness: 4, depth: 3, relevance: 3, clarity: 4 }; // 71

    for (const h of historySpecs) {
      const isLatestDbms = h.slug === "dbms" && h.daysAgo === 1;
      const sampleTurns = isLatestDbms
        ? [
            {
              topicTitle: "Normalization (1NF–BCNF)",
              q: "Why does BCNF resolve anomalies that 3NF can still allow?",
              a: "BCNF requires every non-trivial determinant to be a superkey, which eliminates redundancy when two overlapping candidate keys exist.",
              s: { correctness: 4, depth: 4, relevance: 5, clarity: 4 },
            },
            {
              topicTitle: "B+ Trees & Indexing",
              q: "You mentioned B+ Trees store data pointers only in leaf nodes. How does that structure make range queries faster than a hash index?",
              a: "In a B+ Tree, all leaf nodes are sorted by key and linked sequentially as a doubly linked list. So for a range query like WHERE salary BETWEEN 50000 AND 80000, the engine traverses to the first matching leaf in O(log n) and scans across leaves without going back up the tree. A hash index only supports exact equality lookups.",
              s: { correctness: 4, depth: 3, relevance: 5, clarity: 4 },
              isFollowUp: true,
            },
            {
              topicTitle: "ACID & Isolation Levels",
              q: "How is a Phantom Read different from a Non-Repeatable Read?",
              a: "A non-repeatable read happens when an existing row changes between two reads, while a phantom read happens when a new row matching the WHERE condition appears.",
              s: { correctness: 4, depth: 2, relevance: 4, clarity: 4 },
            },
          ]
        : [
            {
              topicTitle: SUBJECTS.find((x) => x.slug === h.slug)!.topics[0].title,
              q: `Explain ${SUBJECTS.find((x) => x.slug === h.slug)!.topics[0].title} with a practical example.`,
              a: SUBJECTS.find((x) => x.slug === h.slug)!.topics[0].summary,
              s: h.scores,
            },
          ];

      const { totalScore: total } = computeSessionSummary(sampleTurns.map((t) => t.s));
      const startedAt = new Date(Date.now() - h.daysAgo * 86400_000);
      const endsAt = new Date(startedAt.getTime() + h.dur * 60_000);
      const session = await prisma.mockSession.create({
        data: {
          userId: aarav.id,
          subjectId: subjectMap[h.slug].id,
          targetRole: "SDE Intern",
          difficulty: h.diff,
          durationMin: h.dur,
          resumeSnapshot: aarav.resumeText,
          status: "COMPLETED",
          startedAt,
          endsAt,
          completedAt: endsAt,
          totalScore: total,
          isSample: true,
          promptTokens: 1420,
          completionTokens: 640,
          totalLatencyMs: 3200,
        },
      });

      for (let i = 0; i < sampleTurns.length; i++) {
        const st = sampleTurns[i];
        const turnTotal = computeWeightedTotal(st.s);
        const turn = await prisma.sessionTurn.create({
          data: {
            sessionId: session.id,
            turnIndex: i + 1,
            isFollowUp: Boolean(st.isFollowUp),
            topicTitle: st.topicTitle,
            questionText: st.q,
            keyPointsJson: JSON.stringify([
              "Accurate core definition",
              "Concrete production example or trade-off",
              "Clear structure",
            ]),
            answerText: st.a,
            inputMode: "MIXED",
            answeredAt: endsAt,
          },
        });
        await prisma.answerScore.create({
          data: {
            turnId: turn.id,
            status: "SCORED",
            correctness: st.s.correctness,
            depth: st.s.depth,
            relevance: st.s.relevance,
            clarity: st.s.clarity,
            weightedTotal: turnTotal,
            whatYouSaid: isLatestDbms
              ? i === 0
                ? "Correctly stated BCNF's superkey requirement for every non-trivial determinant and connected it to overlapping candidate keys."
                : i === 1
                ? "Accurately explained sorted linked leaf nodes and O(log n) lookup followed by sequential leaf scans vs hash equality lookups."
                : "Clearly distinguished existing-row updates (non-repeatable read) from newly inserted rows matching a predicate (phantom read)."
              : "Addressed the core mechanism accurately and stayed directly on the prompt.",
            quotedEvidence: st.a.split(".")[0] + ".",
            evidenceVerified: true,
            whatToAdd: isLatestDbms
              ? i === 0
                ? "Give a concrete 3-column table example showing a dependency where 3NF passes due to a prime attribute but BCNF fails."
                : i === 1
                ? "Mention high internal-node fan-out keeping tree height to 3–4 disk block reads for millions of rows."
                : "Explain how range locks (next-key locks) or Serializable Snapshot Isolation prevent phantom rows."
              : "Add quantitative trade-offs (disk I/O block reads, complexity bounds, or failure edge cases) to strengthen Depth.",
            trySaying: isLatestDbms
              ? i === 0
                ? "In 3NF a prime attribute on the RHS is allowed, whereas BCNF demands every determinant be a superkey—critical whenever composite candidate keys overlap."
                : i === 1
                ? "Because internal nodes store only keys, each 8KB disk page fits hundreds of pointers—so finding the range start takes 3–4 disk reads, followed by sequential leaf scans."
                : "Repeatable Read locks fetched rows, so preventing phantom inserts into a scanned WHERE range requires gap/next-key locks or Serializable isolation."
              : "State the core mechanism first, then quantify the runtime or storage trade-off with a concrete example.",
            evaluatorLabel: "Hybrid NLP",
            latencyMs: 22 + i * 4,
            usedFallback: false,
            scoredAt: endsAt,
          },
        });
      }
    }
  }

  // 4. Seed 30 Anonymized Blind Study Answers (Rater A = 30/30 locked, Rater B = 22/30 locked)
  const studyCount = await prisma.sessionTurn.count({ where: { inStudySet: true } });
  if (studyCount === 0) {
    const studySession = await prisma.mockSession.create({
      data: {
        userId: ananya.id,
        subjectId: subjectMap["os"].id,
        targetRole: "SDE Intern",
        difficulty: "MEDIUM",
        durationMin: 15,
        status: "COMPLETED",
        endsAt: new Date(),
        completedAt: new Date(),
        totalScore: 76,
        isSample: true,
      },
    });

    const studyAiScoresList: { correctness: number; depth: number; relevance: number; clarity: number }[] = [];

    for (let i = 1; i <= 30; i++) {
      const subjObj = SUBJECTS[(i - 1) % SUBJECTS.length];
      const topicObj = subjObj.topics[(i - 1) % subjObj.topics.length];
      const aiScores = {
        correctness: 3 + (i % 3 === 0 ? 0 : 1),
        depth: 2 + (i % 3),
        relevance: 4 + (i % 2),
        clarity: 3 + (i % 2),
      };
      studyAiScoresList.push(aiScores);
      const turn = await prisma.sessionTurn.create({
        data: {
          sessionId: studySession.id,
          turnIndex: i,
          topicTitle: topicObj.title,
          questionText: `Explain ${topicObj.title} (${subjObj.name}) and its practical trade-offs.`,
          keyPointsJson: JSON.stringify([topicObj.summary, topicObj.workedExample]),
          answerText: `${topicObj.summary} ${topicObj.workedExample}`,
          inputMode: "VOICE",
          answeredAt: new Date(),
          inStudySet: true,
          studyOrder: i,
        },
      });
      await prisma.answerScore.create({
        data: {
          turnId: turn.id,
          status: "SCORED",
          ...aiScores,
          weightedTotal: computeWeightedTotal(aiScores),
          whatYouSaid: "Solid conceptual explanation.",
          quotedEvidence: topicObj.summary.slice(0, 70),
          evidenceVerified: true,
          whatToAdd: "Elaborate on failure edge cases.",
          trySaying: topicObj.workedExample,
          evaluatorLabel: "Hybrid NLP",
          latencyMs: 20 + (i % 7) * 3,
          usedFallback: false,
          scoredAt: new Date(),
        },
      });

      // Rater A (Meera) has locked all 30
      await prisma.blindRating.create({
        data: {
          turnId: turn.id,
          raterId: meera.id,
          ...aiScores,
          weightedTotal: computeWeightedTotal(aiScores),
          locked: true,
          lockedAt: new Date(),
        },
      });

      // Rater B (Vikram) has locked 22 of 30 (leaving 8 open so Study Results starts in Locked state!)
      if (i <= 22) {
        const bScores = {
          correctness: aiScores.correctness,
          depth: Math.max(1, aiScores.depth - (i % 4 === 0 ? 1 : 0)),
          relevance: aiScores.relevance,
          clarity: aiScores.clarity,
        };
        await prisma.blindRating.create({
          data: {
            turnId: turn.id,
            raterId: vikram.id,
            ...bScores,
            weightedTotal: computeWeightedTotal(bScores),
            locked: true,
            lockedAt: new Date(),
          },
        });
      }
    }

    await prisma.mockSession.update({
      where: { id: studySession.id },
      data: { totalScore: computeSessionSummary(studyAiScoresList).totalScore },
    });
  }

  // 6. Seed 2 completed SQL Lab challenges for Aarav so Dashboard & Progress show live SQL progress
  for (const sqlItem of [
    { challengeId: "top-cse-cgpa", bestMs: 0.34, usedIndex: true },
    { challengeId: "avg-lpa-by-tier", bestMs: 0.42, usedIndex: false },
  ]) {
    await prisma.sqlChallengeProgress.upsert({
      where: { userId_challengeId: { userId: aarav.id, challengeId: sqlItem.challengeId } },
      update: {},
      create: {
        userId: aarav.id,
        challengeId: sqlItem.challengeId,
        bestMs: sqlItem.bestMs,
        usedIndex: sqlItem.usedIndex,
      },
    });
  }

  console.log(
    `Seed complete! 7 subjects (incl. System Design LLD), 42 topics, ${REAL_QUESTION_BANK.length} curated & incident questions, 4 users, 5 sample sessions, 2 SQL lab solves, and 30 sample blind-study answers ready.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
