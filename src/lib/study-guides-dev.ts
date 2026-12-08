import type { TopicGuide } from "./study-guides-core";

export const DEV_TOPIC_GUIDES: Record<string, TopicGuide> = {
  // ===================== OOPs (1..6) =====================
  "oops:1": {
    underTheHood: [
      "Encapsulation is about protecting internal invariants by bundling data with the methods that validate mutations—NOT blindly generating public getters and setters for every private field.",
      "Abstraction operates at the design/interface level: exposing *what* a service does (e.g., `evaluateAnswer(input)`) while hiding *how* it works (DeepSeek HTTP calls vs. deterministic mock heuristics).",
      "Together they localize change: changing an internal data structure inside an encapsulated class never ripples to callers that depend only on its abstract contract.",
    ],
    comparisonTable: {
      title: "Encapsulation vs. Abstraction",
      headers: ["Dimension", "Encapsulation", "Abstraction"],
      rows: [
        ["Core Goal", "Protect state & enforce invariants", "Hide complexity behind a clean contract"],
        ["Implemented Via", "Access modifiers (private/protected) + methods", "Interfaces, abstract classes, module APIs"],
        ["Perspective", "Implementation / data-hiding level", "Design / caller-facing level"],
        ["Interviewly Example", "`clampAxis()` keeps scores strictly in 0..5", "`LLMProvider` hides DeepSeek vs. Mock"],
      ],
    },
    codeOrTrace: {
      title: "Real Encapsulation (Enforcing Domain Invariants) in TypeScript/Java",
      lang: "TS",
      code: `class BankAccount {
  private balanceInr = 0; // Hidden state

  // Enforces invariant: balance can never go negative
  withdraw(amount: number): void {
    if (amount <= 0) throw new Error("Amount must be positive");
    if (amount > this.balanceInr) throw new Error("Insufficient funds");
    this.balanceInr -= amount;
  }
}`,
    },
    followUps: [
      {
        question: "If a class has private fields and public getters/setters for every field, is it well-encapsulated?",
        answer: "No—that's an anemic data container. Any caller can set invalid combinations (like `startDate > endDate` or `balance = -500`). True encapsulation exposes domain operations that preserve invariants.",
      },
      {
        question: "When should you prefer an Interface over an Abstract Class?",
        answer: "Use an Interface to define a capability/contract shared by unrelated classes (multiple implementation supported in Java/TS). Use an Abstract Class when tightly related subclasses share common base state and partial implementation.",
      },
    ],
  },
  "oops:2": {
    underTheHood: [
      "Compile-time (static) polymorphism resolves calls at compile time via method overloading or templates/generics with zero runtime indirection.",
      "Runtime (dynamic) polymorphism resolves overridden virtual methods at runtime via dynamic dispatch: in C++, each polymorphic class stores a static `vtable` (array of function pointers), and each object holds a hidden `vptr` pointer to its class's vtable.",
      "Calling `basePtr->render()` dereferences `vptr → vtable[slot]` to jump to the derived override—adding one pointer indirection and preventing inlining unless devirtualized by the JIT/compiler.",
    ],
    comparisonTable: {
      title: "Compile-Time vs. Runtime Polymorphism",
      headers: ["Aspect", "Compile-Time (Overloading)", "Runtime (Overriding)"],
      rows: [
        ["Binding Time", "Compile time (early binding)", "Runtime (late / dynamic dispatch)"],
        ["Mechanism", "Same name, different parameter types/arity", "Derived class redefines base virtual method"],
        ["Runtime Overhead", "Zero", "vtable pointer lookup (~1–2 ns)"],
        ["Return Type Only?", "Cannot overload on return type alone", "Supports covariant return types"],
      ],
    },
    codeOrTrace: {
      title: "C++ vptr & vtable Memory Mechanics + Virtual Destructor",
      lang: "CPP",
      code: `class Evaluator {
public:
  virtual int score(const string& ans) = 0;
  virtual ~Evaluator() = default; // CRITICAL: prevents derived leak!
};

class DeepSeekEvaluator : public Evaluator {
public:
  int score(const string& ans) override { return 85; }
};

Evaluator* e = new DeepSeekEvaluator();
e->score("B+ Tree"); // Follows e->vptr -> DeepSeekEvaluator::vtable[0]
delete e;            // Calls ~DeepSeekEvaluator() THEN ~Evaluator()`,
    },
    followUps: [
      {
        question: "Why can't a constructor be virtual in C++, while a destructor often MUST be?",
        answer: "The `vptr` is initialized *inside* the constructor, so dynamic dispatch cannot happen before the object exists. Conversely, deleting a derived object through a base pointer invokes ONLY the base destructor unless the destructor is virtual, causing resource leaks and undefined behavior.",
      },
      {
        question: "Can static or private methods be overridden in Java?",
        answer: "No. Static methods belong to the class (method hiding, resolved by reference type at compile time) and private methods are invisible to subclasses.",
      },
    ],
  },
  "oops:3": {
    underTheHood: [
      "Inheritance models a strict behavioral `is-a` relationship and creates the strongest coupling in OOP: any change in a parent class can silently break distant subclasses (the Fragile Base Class Problem).",
      "Composition models a `has-a` relationship by injecting small collaborator interfaces—letting you combine and swap behaviors dynamically at runtime without an exponential class hierarchy explosion.",
      "Rule of thumb: Favor Composition over Inheritance unless the subclass satisfies Liskov Substitution (every caller expecting Base works seamlessly with Subclass).",
    ],
    comparisonTable: {
      title: "Inheritance vs. Composition",
      headers: ["Criteria", "Inheritance (is-a)", "Composition (has-a)"],
      rows: [
        ["Coupling", "Tight (white-box reuse)", "Loose (black-box via interfaces)"],
        ["Runtime Flexibility", "Fixed at compile time", "Swappable at runtime (Strategy)"],
        ["Multiple Behaviors", "Diamond problem / class explosion", "Inject multiple collaborators cleanly"],
        ["Unit Testing", "Harder to isolate from base", "Easy to mock injected dependencies"],
      ],
    },
    codeOrTrace: {
      title: "Replacing Brittle Inheritance with Clean Composition",
      lang: "TS",
      code: `// Brittle Inheritance: EmailAndSmsUrgentNotifier extends EmailNotifier...
// Clean Composition:
interface Channel { send(msg: string): Promise<void>; }

class NotificationService {
  constructor(private readonly channels: Channel[]) {}
  async notifyAll(msg: string) {
    await Promise.all(this.channels.map((c) => c.send(msg)));
  }
}`,
    },
    followUps: [
      {
        question: "What is the Diamond Problem in multiple inheritance and how do C++ and Java solve it?",
        answer: "If D inherits from both B and C, which both inherit from A, D gets two ambiguous copies of A's state. C++ solves it with `virtual` inheritance (one shared A base); Java disallows multiple class inheritance and allows multiple interfaces (requiring explicit override if two default methods clash).",
      },
      {
        question: "Give a classic example where inheritance looks intuitive mathematically but breaks LSP.",
        answer: "`Square extends Rectangle`. If a caller sets `rect.setWidth(5); rect.setHeight(10);` and asserts `area == 50`, a `Square` overriding `setHeight` to also mutate `width` breaks Rectangle's postcondition (`area == 100`).",
      },
    ],
  },
  "oops:4": {
    underTheHood: [
      "SOLID is not a set of buzzwords to memorize—each principle targets a specific maintenance failure in growing software systems.",
      "SRP (Single Responsibility) keeps modules cohesive (one reason to change); OCP (Open/Closed) lets you add new providers/rules without modifying tested core logic; LSP protects behavioral contracts.",
      "ISP (Interface Segregation) avoids bloated 'fat interfaces' forcing dummy implementations; DIP (Dependency Inversion) makes high-level business logic depend on abstractions instead of concrete external APIs or DB drivers.",
    ],
    comparisonTable: {
      title: "SOLID Principles Mapped to Real Code",
      headers: ["Letter", "Principle", "Smell When Violated", "Real Fix"],
      rows: [
        ["S", "Single Responsibility", "1,000-line God class doing auth + SQL + email", "Split AuthService, ScoringService, LLMAdapter"],
        ["O", "Open / Closed", "Giant if/else edited for every new payment/LLM", "Polymorphic Strategy / Provider interface"],
        ["L", "Liskov Substitution", "Subclass throws UnsupportedOperationException", "Redesign hierarchy or use composition"],
        ["I", "Interface Segregation", "ReadOnlyStore forced to implement delete()", "Split ReadableRepo & WritableRepo"],
        ["D", "Dependency Inversion", "Service hardcodes `new DeepSeekClient()`", "Inject `LLMClient` interface (mockable in tests)"],
      ],
    },
    codeOrTrace: {
      title: "Dependency Inversion (DIP) Enabling Deterministic Unit Testing",
      lang: "TS",
      code: `interface Scorer {
  evaluate(answer: string): Promise<{ total: number }>;
}

// High-level orchestrator depends ONLY on Scorer interface:
async function gradeTurn(scorer: Scorer, answer: string) {
  const res = await scorer.evaluate(answer);
  return Math.max(0, Math.min(100, res.total));
}
// Production injects DeepSeekScorer; Vitest injects MockScorer!`,
    },
    followUps: [
      {
        question: "How did you apply SOLID principles inside Interviewly itself?",
        answer: "SRP: `scoring.ts` owns pure math/statistics, `llm.ts` owns AI calls, and `auth.ts` owns JWT/bcrypt. DIP/OCP: swapping DeepSeek, Gemini, Groq, or Mock happens strictly through the provider adapter in `llm.ts` without modifying a single route handler.",
      },
      {
        question: "Can over-applying SOLID hurt a small project?",
        answer: "Yes—creating premature interfaces for single-implementation helpers adds indirection without value (over-abstraction). Apply abstractions at real variation seams (external APIs, storage, pricing/scoring rules).",
      },
    ],
  },
  "oops:5": {
    underTheHood: [
      "Creational patterns control object instantiation (Factory decouples construction; Builder constructs complex multi-option objects cleanly); Structural patterns compose interfaces (Adapter wraps incompatible APIs; Decorator stacks behavior); Behavioral patterns orchestrate interaction (Strategy swaps algorithms; Observer broadcasts domain events).",
      "Interviewers want to hear *what problem the pattern solved* and *what complexity it introduced*, not textbook UML names.",
    ],
    comparisonTable: {
      title: "Top 5 Placement Interview Design Patterns",
      headers: ["Pattern", "Category", "Problem Solved", "Real-World Example"],
      rows: [
        ["Factory", "Creational", "Centralizes conditional object creation", "Creating Postgres vs. SQLite DB client"],
        ["Strategy", "Behavioral", "Swaps algorithms at runtime cleanly", "Shipping cost / LLM provider / Sorting policy"],
        ["Observer", "Behavioral", "Decouples event producer from N listeners", "React state / EventEmitter / Order webhooks"],
        ["Adapter", "Structural", "Bridges incompatible 3rd-party APIs", "OpenAI-compatible wrapper for DeepSeek/Gemini"],
        ["Decorator", "Structural", "Adds behavior dynamically without subclassing", "Adding caching/logging around an HTTP client"],
      ],
    },
    codeOrTrace: {
      title: "Observer Pattern Decoupling Session Completion",
      lang: "TS",
      code: `type SessionListener = (sessionId: string) => void;

class SessionEvents {
  private listeners: SessionListener[] = [];
  subscribe(fn: SessionListener) { this.listeners.push(fn); }
  emitCompleted(id: string) { this.listeners.forEach((fn) => fn(id)); }
}
// Telemetry logger & weak-topic updater subscribe independently!`,
    },
    followUps: [
      {
        question: "Why do senior engineers caution against overusing the Singleton pattern?",
        answer: "Global mutable Singletons hide hidden dependencies, make parallel unit tests interfere with each other's shared state, and complicate multithreaded locking. Dependency Injection gives single-instance lifecycle control cleanly.",
      },
      {
        question: "What is the difference between Strategy and Decorator?",
        answer: "Strategy *replaces* the core algorithm entirely (e.g., Stripe vs. Razorpay). Decorator *wraps* an existing object to layer extra behavior before/after calls (e.g., RetryDecorator wrapping LoggingDecorator wrapping HttpClient).",
      },
    ],
  },
  "oops:6": {
    underTheHood: [
      "Stack allocation is LIFO and almost free (just moves the stack pointer); Heap allocation manages dynamic lifetimes across scopes and requires either manual/RAII deallocation (C++/Rust) or Garbage Collection (Java/JS/Go).",
      "Generational Garbage Collectors (JVM G1/ZGC, V8 Orinoco) exploit the Weak Generational Hypothesis ('most objects die young') by frequently scanning a small Young Generation (fast minor GC) and rarely scanning the Old Generation (major GC).",
      "Mark-and-Sweep traces live objects starting from GC Roots (stack frames, globals, active closures)—so cyclic references between unreachable objects ARE collected cleanly (unlike naive Reference Counting!).",
    ],
    comparisonTable: {
      title: "C++ RAII vs. Tracing Garbage Collection",
      headers: ["Aspect", "C++ RAII (unique_ptr / shared_ptr)", "Tracing GC (JVM / V8)"],
      rows: [
        ["Cleanup Timing", "Deterministic (exact scope exit)", "Non-deterministic (GC pause / concurrent)"],
        ["Non-Memory Resources", "Frees locks, files, sockets automatically", "Needs explicit try-with-resources / finally"],
        ["Cyclic References", "`shared_ptr` leaks unless `weak_ptr` used", "Collected automatically by reachability tracing"],
        ["Developer Risk", "Dangling pointers / double-free if raw", "Memory leaks via retained references & GC pauses"],
      ],
    },
    codeOrTrace: {
      title: "Common Memory Leak in Garbage-Collected JavaScript / React",
      lang: "TS",
      code: `// LEAK: window listener holds closure over component state forever!
useEffect(() => {
  const onResize = () => setWidth(window.innerWidth);
  window.addEventListener("resize", onResize);
  // FIX: always return cleanup so GC can reclaim closure on unmount
  return () => window.removeEventListener("resize", onResize);
}, []);`,
    },
    followUps: [
      {
        question: "How does `std::weak_ptr` break a reference cycle between two `std::shared_ptr` objects?",
        answer: "`weak_ptr` observes a shared object without incrementing its strong reference count. When all strong `shared_ptr` owners go out of scope, the object is destroyed cleanly instead of leaking forever.",
      },
      {
        question: "If Java/JS has automatic Garbage Collection, why do production servers still crash with OutOfMemoryError?",
        answer: "GC only frees *unreachable* objects. Unbounded in-memory caches/Maps, forgotten event listeners, unclosed streams, or huge retained closures keep dead data reachable from GC roots until the heap fills up.",
      },
    ],
  },

  // ===================== DSA Conceptual (1..6) =====================
  "dsa:1": {
    underTheHood: [
      "A Hash Table computes `bucket = hash(key) % capacity` for O(1) average lookup, insert, and delete. When two distinct keys map to the same bucket (Collision), implementations use Separate Chaining (linked list/tree per bucket) or Open Addressing (linear/quadratic probing inside the array).",
      "When Load Factor (`n / capacity`) crosses a threshold (~0.75 in Java `HashMap`), the table doubles capacity and rehashes every key so chain lengths stay O(1) on average.",
      "Since Java 8, buckets with ≥8 colliding entries convert from a linked list O(k) into a Red-Black Tree O(log k) to prevent hash-flooding Denial-of-Service attacks.",
    ],
    comparisonTable: {
      title: "Separate Chaining vs. Open Addressing",
      headers: ["Dimension", "Separate Chaining", "Open Addressing (Linear Probing)"],
      rows: [
        ["Cache Locality", "Worse (pointer chasing across heap)", "Excellent (contiguous flat array)"],
        ["High Load Factor (>0.8)", "Degrades gracefully", "Severe primary clustering slowdown"],
        ["Deletion", "Simple list/tree removal", "Needs Tombstone markers"],
        ["Used In", "Java HashMap, C++ unordered_map", "Python dict, Rust HashMap (SwissTable)"],
      ],
    },
    codeOrTrace: {
      title: "Why equals() and hashCode() Contract Is Mandatory",
      lang: "TEXT",
      code: `Rule 1: If a.equals(b) == true  -> a.hashCode() MUST equal b.hashCode()
Rule 2: If a.hashCode() == b.hashCode() -> a.equals(b) MAY be false (collision)

Bug if broken: Storing a mutable key (or overriding equals without hashCode)
causes map.get(key) to look in the WRONG bucket and return null!`,
    },
    followUps: [
      {
        question: "Why should HashMap keys ideally be immutable (like Strings or Integers)?",
        answer: "If you mutate a field used in `hashCode()` after inserting the key into a HashMap, its bucket index changes—making the entry unreachable on future `get()` or `remove()` calls (a silent memory leak).",
      },
      {
        question: "When does a HashMap degrade to O(n) lookup?",
        answer: "When a poor hash function (or maliciously crafted colliding inputs) hashes all n keys into the exact same bucket in a chaining implementation without treeification.",
      },
    ],
  },
  "dsa:2": {
    underTheHood: [
      "A Binary Heap is a complete binary tree stored compactly in a flat array (zero pointer overhead!): for node `i`, left child = `2i + 1`, right child = `2i + 2`, parent = `floor((i-1)/2)`.",
      "It maintains only the partial Heap Order Property (parent ≤ children for min-heap), NOT full sorted order—yielding O(1) peek, O(log n) push/pop, and O(N) bottom-up build (`heapify`).",
      "Top-K streaming problems use a **Min-Heap of size K** (for Top-K largest!) so the smallest of the current K winners sits at the root and gets evicted in O(log K) whenever a larger element arrives.",
    ],
    comparisonTable: {
      title: "Min-Heap vs. Sorted Array vs. Balanced BST",
      headers: ["Operation", "Binary Heap", "Sorted Array", "Balanced BST"],
      rows: [
        ["Find Min / Max", "O(1)", "O(1)", "O(log n)"],
        ["Insert", "O(log n)", "O(n) shift", "O(log n)"],
        ["Extract Min", "O(log n)", "O(n) / O(1) end", "O(log n)"],
        ["Build from N items", "O(N) Floyd's heapify", "O(N log N)", "O(N log N)"],
        ["Search arbitrary key", "O(N)", "O(log n)", "O(log n)"],
      ],
    },
    codeOrTrace: {
      title: "Why Top-K Largest Uses a MIN-Heap (Not Max-Heap)",
      lang: "TEXT",
      code: `Stream: [12, 4, 99, 31, 7, 85], find Top K=3 largest:
  Keep Min-Heap of size <= 3:
  Push 12, 4, 99 -> Heap = [4, 12, 99] (root=4 is the weakest of Top 3)
  See 31 > 4     -> Pop 4, Push 31 -> Heap = [12, 31, 99]
  See 7  < 12    -> Skip in O(1)!
  See 85 > 12    -> Pop 12, Push 85 -> Heap = [31, 85, 99]
Total: O(N log K) time, O(K) RAM — works on infinite streams!`,
    },
    followUps: [
      {
        question: "Why is bottom-up `buildHeap` O(N) instead of O(N log N)?",
        answer: "Half the nodes are leaves (height 0, 0 swaps), a quarter sit at height 1 (≤1 swap), an eighth at height 2 (≤2 swaps). The geometric series `Σ (N / 2^(h+1)) · h` converges strictly to `≤ N` operations.",
      },
      {
        question: "How do you compute a running Median from a live stream of numbers?",
        answer: "Maintain two heaps: a Max-Heap for the lower half and a Min-Heap for the upper half, keeping their sizes within ±1. Each insertion takes O(log n) and median lookup is O(1).",
      },
    ],
  },
  "dsa:3": {
    underTheHood: [
      "Both BFS (Queue) and DFS (Stack/Recursion) visit every vertex and edge once in O(V + E) time using an Adjacency List, versus O(V²) for an Adjacency Matrix.",
      "BFS explores strictly by hop distance—guaranteeing shortest paths in unweighted graphs. DFS dives deep, naturally powering cycle detection, topological sorting (DAG dependency resolution), and strongly connected components.",
      "For weighted shortest paths: Dijkstra (Min-Heap, O((V+E) log V)) requires non-negative weights; Bellman-Ford (O(V·E)) handles negative weights and detects negative cycles.",
    ],
    comparisonTable: {
      title: "Graph Traversal & Shortest Path Selection Guide",
      headers: ["Algorithm", "Time (Adj List)", "Edge Weights", "Primary Use Case"],
      rows: [
        ["BFS", "O(V + E)", "Unweighted", "Minimum hops, level-order traversal"],
        ["DFS", "O(V + E)", "Any", "Cycle detection, topological sort, bridges/SCC"],
        ["Dijkstra (Min-Heap)", "O((V + E) log V)", "Non-negative only", "GPS routing, network OSPF shortest path"],
        ["Bellman-Ford", "O(V · E)", "Allows negative", "Currency arbitrage / negative cycle detection"],
      ],
    },
    codeOrTrace: {
      title: "Why Dijkstra Fails on Negative Edge Weights",
      lang: "TEXT",
      code: `Graph: A --(2)--> B,  A --(5)--> C,  C --(-10)--> B
1. Pop A (dist=0): relax B=2, C=5
2. Pop B (dist=2): Dijkstra marks B PERMANENTLY SETTLED!
3. Pop C (dist=5): discovers A->C->B = 5 + (-10) = -5,
   but B was already finalized -> WRONG ANSWER (2 instead of -5)!`,
    },
    followUps: [
      {
        question: "How do you detect a cycle in a Directed Graph vs. an Undirected Graph?",
        answer: "In an undirected graph, seeing any already-visited neighbor that isn't your immediate parent means a cycle (or use Union-Find). In a directed graph, a visited node in another finished branch isn't a cycle—you must track 3 states (Unvisited / Visiting-in-current-DFS-stack / Visited) or check if Kahn's BFS topological sort processes fewer than V nodes.",
      },
      {
        question: "When is an Adjacency Matrix better than an Adjacency List?",
        answer: "For dense graphs (`E ≈ V²`) or when you need O(1) `hasEdge(u, v)` lookups and V is small enough that V² memory fits comfortably in RAM.",
      },
    ],
  },
  "dsa:4": {
    underTheHood: [
      "Dynamic Programming applies when a problem has (1) Optimal Substructure (optimal solution builds from optimal sub-solutions) and (2) Overlapping Subproblems (naive recursion recomputes identical states exponentially).",
      "Every DP solution reduces to 4 clear steps in an interview: define the State `dp[i][j]`, write the Recurrence Transition, state Base Cases, and decide Computation Order (top-down memoization vs. bottom-up tabulation + space optimization).",
      "Space optimization often drops 2D `O(N·W)` tables down to 1D `O(W)` rolling arrays when row `i` only depends on row `i-1`.",
    ],
    comparisonTable: {
      title: "Top-Down Memoization vs. Bottom-Up Tabulation vs. Greedy",
      headers: ["Approach", "Mechanics", "Space / Overhead", "When to Use"],
      rows: [
        ["Top-Down (Memo)", "Recursion + cache map/array", "Recursion stack overhead", "Only sparse subproblems reachable; faster to reason"],
        ["Bottom-Up (Tab)", "Iterative loops filling table", "No stack overflow; easy O(W) rolling opt", "Dense states & production performance"],
        ["Greedy", "Irrevocable local best choice", "O(1) / O(n log n) sort", "ONLY when greedy-choice property holds (e.g., Activity Selection)"],
      ],
    },
    codeOrTrace: {
      title: "Counterexample: Where Greedy Fails and DP Succeeds (Coin Change)",
      lang: "TEXT",
      code: `Coins = [1, 3, 4], Target = 6
  Greedy picks largest coin first: 4 + 1 + 1 = 3 coins (SUBOPTIMAL!)
  DP checks all choices:           3 + 3     = 2 coins (OPTIMAL!)
  Recurrence: dp[x] = 1 + min(dp[x - c] for c in coins if c <= x)`,
    },
    followUps: [
      {
        question: "In 1D space-optimized 0/1 Knapsack, why must the inner weight loop run BACKWARDS (`w = W down to weight[i]`)?",
        answer: "Iterating backwards ensures `dp[w - weight[i]]` still holds the value from the PREVIOUS row (using each item at most once). Iterating forwards reuses the current item multiple times—which actually solves Unbounded Knapsack!",
      },
      {
        question: "How do you recognize a DP problem during an interview within 60 seconds?",
        answer: "Look for optimization/counting phrasing ('minimum cost', 'maximum profit', 'number of ways', 'is it possible') where decisions at step `i` affect remaining constraints and greedy counterexamples exist.",
      },
    ],
  },
  "dsa:5": {
    underTheHood: [
      "Self-balancing BSTs (AVL trees with strict height balance ≤1; Red-Black trees with relaxed 2× balance for fewer rotations) keep tree height strictly `O(log n)`, guaranteeing worst-case lookup, insert, delete, and sorted range traversal.",
      "Tries (Prefix Trees) decompose strings by character along edges so lookup takes `O(L)` where `L` is word length—completely independent of whether the dictionary holds 100 or 10 million words.",
      "Compressed Tries (Radix Trees / Patricia Tries) collapse single-child chains into multi-character edge labels, slashing memory overhead in HTTP routers and IP routing tables.",
    ],
    comparisonTable: {
      title: "Hash Map vs. Balanced BST vs. Trie",
      headers: ["Capability", "Hash Map", "Balanced BST (Red-Black)", "Trie (Prefix Tree)"],
      rows: [
        ["Exact Lookup", "O(1) avg / O(n) worst", "O(log n) worst", "O(L) word length"],
        ["Prefix Search / Autocomplete", "O(N · L) scan", "O(log n + K)", "O(L + K) optimal"],
        ["Sorted Order / Range", "No", "Yes (in-order traversal)", "Yes (lexicographic DFS)"],
        ["Memory Footprint", "Compact", "Compact", "High (mitigated by Radix Tree)"],
      ],
    },
    codeOrTrace: {
      title: "Trie Prefix Lookup vs. Radix Tree Compression",
      lang: "TEXT",
      code: `Naive Trie for ["interview", "internal"]:
  i -> n -> t -> e -> r -> [v -> i -> e -> w*]
                           [n -> a -> l*]     (14 nodes!)

Radix Tree (Compressed Trie):
  "inter" -> ["view*"]
             ["nal*"]                          (3 nodes — huge RAM savings!)`,
    },
    followUps: [
      {
        question: "Why do `std::map` (C++) and `TreeMap` (Java) use Red-Black Trees instead of AVL Trees?",
        answer: "AVL trees are more strictly balanced (slightly faster lookups), but require more rotations on inserts and deletes. Red-Black trees guarantee at most 2–3 rotations per mutation, giving better all-around mixed read/write performance.",
      },
      {
        question: "How would you design a typeahead autocomplete ranking top-5 popular queries?",
        answer: "Store a precomputed top-5 popular query list at each Trie node (updated asynchronously on write/batch) so serving autocomplete suggestions on every keystroke takes O(L) without traversing the entire subtree.",
      },
    ],
  },
  "dsa:6": {
    underTheHood: [
      "Amortized analysis proves that even when an operation occasionally triggers an expensive O(n) spike (dynamic array doubling, hash table rehashing, Union-Find path compression), the average cost per operation over ANY worst-case sequence of n calls stays O(1).",
      "Classic space-time trade-offs turn brute-force O(n²) scans into O(n) linear passes: Hash Sets (Two Sum), Prefix Sums (range sum in O(1)), Monotonic Stacks (Next Greater Element), and Sliding Windows.",
      "Always clarify BOTH Time Complexity AND Auxiliary Space Complexity (including recursion call-stack depth!) during placement interviews.",
    ],
    comparisonTable: {
      title: "High-Yield Space-Time Optimization Patterns",
      headers: ["Pattern", "Brute Force", "Optimized Time", "Extra Space"],
      rows: [
        ["Hash Map Lookup (Two Sum)", "O(n²)", "O(n)", "O(n)"],
        ["Sliding Window / Two Pointers", "O(n²)", "O(n)", "O(1)"],
        ["Monotonic Stack (Next Greater)", "O(n²)", "O(n)", "O(n)"],
        ["Prefix Sum Array (Q range sums)", "O(Q · n)", "O(n + Q)", "O(n)"],
      ],
    },
    codeOrTrace: {
      title: "Aggregate Proof: Dynamic Array Push Is O(1) Amortized",
      lang: "TEXT",
      code: `Start capacity = 1; double on overflow across N = 8 pushes:
  Push 1: 1 write
  Push 2: resize(2) -> 1 copy + 1 write
  Push 3: resize(4) -> 2 copies + 1 write
  Push 4: 1 write
  Push 5: resize(8) -> 4 copies + 1 write
  Push 6,7,8: 1 write each
Total work = N writes + (1 + 2 + 4 + ... + N/2) copies < 3N  =>  O(1) amortized!`,
    },
    followUps: [
      {
        question: "Why don't dynamic arrays grow by a fixed constant (+100 slots) instead of multiplying by 2×?",
        answer: "Additive resizing triggers O(n/100) copies of size 100, 200, 300... summing to O(n²) total copies across n pushes → O(n) amortized per push instead of O(1)!",
      },
      {
        question: "When is amortized O(1) unacceptable in production?",
        answer: "In hard real-time systems (high-frequency trading, avionics, audio DSP) where a single O(n) stop-the-world resize spike violates strict tail latency SLAs.",
      },
    ],
  },

  // ===================== Frontend (1..6) =====================
  "frontend:1": {
    underTheHood: [
      "JavaScript executes on a single main thread with one Call Stack. Async work (timers, fetch, DOM events) runs in Browser Web APIs (or libuv in Node.js) and enqueues callbacks into two distinct queues.",
      "After EVERY single Macrotask (`setTimeout`, `setInterval`, UI click, I/O), the Event Loop completely drains the ENTIRE Microtask Queue (`Promise.then`, `await` continuations, `queueMicrotask`) before checking if the browser needs to repaint or pick the next Macrotask.",
      "Warning: infinitely scheduling microtasks inside microtasks starves BOTH rendering (frozen tab!) and timers.",
    ],
    comparisonTable: {
      title: "Call Stack vs. Microtask Queue vs. Macrotask Queue",
      headers: ["Queue / Stage", "Examples", "Execution Priority", "Can Starve Paint?"],
      rows: [
        ["Call Stack (Sync)", "Normal JS functions, loops", "1st (runs to completion)", "Yes (blocks main thread)"],
        ["Microtask Queue", "Promise.then, await, queueMicrotask", "2nd (drained COMPLETELY)", "Yes if recursive microtasks"],
        ["Render / rAF", "requestAnimationFrame, Layout, Paint", "Before next frame (~16.6ms)", "Skipped if main thread busy"],
        ["Macrotask Queue", "setTimeout, setInterval, DOM events", "3rd (1 task per loop tick)", "No (yields between tasks)"],
      ],
    },
    codeOrTrace: {
      title: "Classic Event Loop Output Puzzle (Asked in 80% of FE Interviews)",
      lang: "JS",
      code: `console.log("1: sync");
setTimeout(() => console.log("2: macrotask"), 0);
Promise.resolve().then(() => console.log("3: microtask"));
console.log("4: sync end");

// Exact Output Order:
// 1: sync
// 4: sync end
// 3: microtask   <-- drains BEFORE macrotask even with 0ms timer!
// 2: macrotask`,
    },
    followUps: [
      {
        question: "What does `await` actually do under the hood?",
        answer: "`await expr` suspends the async function, wraps `expr` in `Promise.resolve(expr)`, yields the call stack back to the caller, and schedules everything after `await` as a `.then()` microtask continuation once the promise settles.",
      },
      {
        question: "Why can `setTimeout(fn, 100)` fire after 350ms instead of 100ms?",
        answer: "`100ms` is the *minimum* delay before the callback enters the macrotask queue—not a guaranteed execution time. If the call stack or microtask queue is blocked for 350ms, the timer waits.",
      },
    ],
  },
  "frontend:2": {
    underTheHood: [
      "JavaScript uses Lexical (static) Scoping: variable visibility is determined by where functions are written in source code, not where they are invoked.",
      "A Closure is formed whenever an inner function references variables from its enclosing outer scope and escapes (e.g., returned, passed to a timer/event listener). The JS engine allocates those captured bindings on the heap so they stay alive after the outer stack frame pops.",
      "Closures power module privacy, memoization, currying, `debounce`/`throttle`, and React Hooks—but stale closures in `useEffect` are one of the most common React bugs.",
    ],
    comparisonTable: {
      title: "`var` vs. `let` vs. `const` in Closures",
      headers: ["Keyword", "Scope", "Hoisting Behavior", "In `for` Loop Closure"],
      rows: [
        ["var", "Function-scoped", "Hoisted & initialized `undefined`", "All callbacks share ONE binding (prints N)"],
        ["let", "Block-scoped", "Hoisted in Temporal Dead Zone (TDZ)", "Fresh binding per iteration (prints 0..N-1)"],
        ["const", "Block-scoped", "Hoisted in TDZ; no reassignment", "Binding immutable (object properties still mutable)"],
      ],
    },
    codeOrTrace: {
      title: "Production Closure Pattern: Reusable Debounce Utility",
      lang: "JS",
      code: `function debounce(fn, delayMs) {
  let timerId = null; // Captured in closure — private & persistent!
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delayMs);
  };
}
const searchApi = debounce((q) => fetch("/api/search?q=" + q), 300);`,
    },
    followUps: [
      {
        question: "What is a Stale Closure bug in React `useEffect`?",
        answer: "When an effect or `setInterval` captures an old render's `count` state because `count` was omitted from the dependency array. Fix it by including dependencies properly or using a functional state updater: `setCount(prev => prev + 1)`.",
      },
      {
        question: "Does a closure copy primitive values or capture live references?",
        answer: "It captures live lexical *bindings* (references to the variable environment), NOT snapshot copies—so mutating the variable later is visible inside the closure.",
      },
    ],
  },
  "frontend:3": {
    underTheHood: [
      "React represents UI as lightweight Fiber trees in memory. On state update, React builds a work-in-progress Fiber tree and diffs it against the current tree in O(n) time (instead of O(n³) general tree diffing) using two heuristics: different element types tear down & remount, and sibling lists match by stable `key`.",
      "React Hooks (`useState`, `useEffect`, `useMemo`) are stored as a linked list on each component's Fiber node indexed strictly by call order—which is why hooks can NEVER be called inside `if` statements or loops.",
      "Keys must be stable, unique IDs from your data—using array index as a key corrupts uncontrolled inputs and triggers unnecessary re-renders whenever items are inserted, deleted, or reordered.",
    ],
    comparisonTable: {
      title: "React Rendering Optimization Tools",
      headers: ["API", "What It Caches", "When to Use", "Common Mistake"],
      rows: [
        ["React.memo", "Rendered component output", "Pure child receiving stable props in heavy tree", "Useless if parent passes fresh inline `{}` / `() => {}`"],
        ["useMemo", "Computed value", "Expensive calculation or referential equality", "Wrapping trivial math (costs more than recomputing)"],
        ["useCallback", "Function reference", "Stabilizing callback passed to `React.memo` child / effect", "Using everywhere without measuring"],
      ],
    },
    codeOrTrace: {
      title: "Why Array Index Keys Corrupt Form State on Reorder",
      lang: "TSX",
      code: `// BUG: Deleting item 0 shifts item 1 into key={0} -> React reuses
// the old DOM <input> value on the WRONG student row!
{items.map((item, idx) => <Row key={idx} item={item} />)}

// FIX: Stable domain ID lets React move/remove the exact Fiber node
{items.map((item) => <Row key={item.id} item={item} />)}`,
    },
    followUps: [
      {
        question: "Is React's Virtual DOM always faster than vanilla DOM manipulation?",
        answer: "No! Hand-tuned direct DOM updates have zero diffing overhead. React's Virtual DOM gives *predictable declarative UI* with 'fast-enough' batched minimal DOM updates across complex interactive apps.",
      },
      {
        question: "What is the difference between Controlled and Uncontrolled form components?",
        answer: "In a Controlled input, React state is the single source of truth (`value={state}` + `onChange`). In an Uncontrolled input, the DOM element holds its own state and React reads it on demand via `useRef` or `FormData`.",
      },
    ],
  },
  "frontend:4": {
    underTheHood: [
      "Critical Rendering Path (CRP): HTML → DOM, CSS → CSSOM, DOM + CSSOM → Render Tree (visible nodes only) → Layout / Reflow (exact x, y, width, height) → Paint (rasterize pixels/text/shadows) → Composite (GPU stitches layers onto screen).",
      "Mutating geometric properties (`width`, `top`, `left`, `font-size`) triggers Layout → Paint → Composite. Mutating `color` or `background` skips Layout (Paint → Composite). Mutating `transform` or `opacity` skips BOTH Layout and Paint, running directly on the GPU compositor at 60/120 fps.",
      "Forced Synchronous Layout (Layout Thrashing) occurs when JS alternates DOM style writes with layout reads (`offsetHeight`, `getBoundingClientRect()`) inside a loop—forcing the browser to recompute layout synchronously every iteration.",
    ],
    comparisonTable: {
      title: "CSS Property Pipeline Cost",
      headers: ["CSS Property Changed", "Layout (Reflow)", "Paint", "Composite (GPU)", "60fps Safe?"],
      rows: [
        ["width / height / top / left", "Yes", "Yes", "Yes", "No (janky)"],
        ["color / background / box-shadow", "No", "Yes", "Yes", "Moderate"],
        ["transform / opacity", "No", "No", "Yes (GPU layer)", "Yes (silky 60fps)"],
      ],
    },
    codeOrTrace: {
      title: "Fixing Layout Thrashing by Batching Reads Before Writes",
      lang: "JS",
      code: `// BAD: Interleaved Read -> Write -> Read -> Write (N forced reflows!)
cards.forEach((el) => {
  const h = el.offsetHeight;      // Forces synchronous Layout!
  el.style.height = h + 10 + "px";
});

// GOOD: Batch all reads, then batch all writes (1 single Layout!)
const heights = cards.map((el) => el.offsetHeight);
cards.forEach((el, i) => { el.style.height = heights[i] + 10 + "px"; });`,
    },
    followUps: [
      {
        question: "How do `<script defer>` and `<script async>` differ during HTML parsing?",
        answer: "Both download without blocking HTML parsing. `async` pauses HTML parsing immediately when downloaded to execute (unordered—good for independent analytics). `defer` waits until HTML parsing finishes and executes in document order before `DOMContentLoaded`.",
      },
      {
        question: "Why does `display: none` hide an element from the Render Tree while `visibility: hidden` keeps it?",
        answer: "`display: none` removes the element completely from Layout (0 space taken). `visibility: hidden` keeps its geometric box in Layout/Render Tree and simply skips painting its pixels.",
      },
    ],
  },
  "frontend:5": {
    underTheHood: [
      "XSS (Cross-Site Scripting) injects attacker JavaScript into your origin (Stored, Reflected, or DOM-based). Primary defenses: auto-escaping frameworks (React escapes JSX by default unless `dangerouslySetInnerHTML` is abused), strict Content Security Policy (CSP), and `HttpOnly` cookies so even if XSS occurs, session JWTs cannot be read by JS.",
      "CSRF (Cross-Site Request Forgery) exploits the fact that browsers automatically attach cookies to cross-origin requests. Defend with `SameSite=Lax` or `Strict` cookies + anti-CSRF tokens / Origin header verification.",
      "CORS (Cross-Origin Resource Sharing) is a BROWSER security policy (NOT a server firewall—curl/Postman ignore CORS!). Servers opt into cross-origin browser reads via `Access-Control-Allow-Origin` and preflight `OPTIONS` checks.",
    ],
    comparisonTable: {
      title: "Web Security Threats & Concrete Defenses",
      headers: ["Attack / Mechanism", "How It Exploits Browser", "Primary Defenses"],
      rows: [
        ["XSS", "Runs attacker JS inside trusted origin", "Output escaping, CSP header, HttpOnly cookies"],
        ["CSRF", "Forged cross-site form/fetch sends victim cookies", "SameSite=Lax/Strict cookies, CSRF token, Origin check"],
        ["Clickjacking", "Invisible iframe tricks user into clicking button", "CSP `frame-ancestors 'none'` / X-Frame-Options"],
        ["CORS", "Browser blocks cross-origin JS response reads", "Explicit allowlist (never `*` with credentials!)"],
      ],
    },
    codeOrTrace: {
      title: "Production Session Cookie Configuration (Used in Interviewly)",
      lang: "TS",
      code: `response.cookies.set("interviewly_session", jwtToken, {
  httpOnly: true,               // Blocks document.cookie access (XSS defense)
  sameSite: "lax",              // Blocks cross-site POST forgery (CSRF defense)
  secure: process.env.NODE_ENV === "production", // HTTPS only in prod
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
});`,
    },
    followUps: [
      {
        question: "Why is setting `Access-Control-Allow-Origin: *` together with `Access-Control-Allow-Credentials: true` rejected by browsers?",
        answer: "Because that would let ANY malicious website on the internet make authenticated credentialed requests to your API and read the victim's private response data. Browsers require an explicit single origin echo when credentials are enabled.",
      },
      {
        question: "Why shouldn't you store JWT auth tokens in `localStorage`?",
        answer: "Every script on the page (including compromised npm packages or analytics tags) can call `localStorage.getItem('token')` and exfiltrate the user's session immediately. `HttpOnly` cookies are invisible to JavaScript.",
      },
    ],
  },
  "frontend:6": {
    underTheHood: [
      "Core Web Vitals quantify real-user perceived performance: LCP (Largest Contentful Paint ≤ 2.5s — loading), INP (Interaction to Next Paint ≤ 200ms — responsiveness), and CLS (Cumulative Layout Shift ≤ 0.1 — visual stability).",
      "HTTP Caching separates immutable content-hashed static assets (`Cache-Control: public, max-age=31536000, immutable` for `/_next/static/*`) from HTML documents (`no-cache` or short `s-maxage` + `stale-while-revalidate` + `ETag` conditional `304 Not Modified`).",
      "Modern Next.js/React apps combine Server Components (zero client JS for DB/Markdown rendering), route-based code-splitting, and lazy dynamic imports to keep First Load JS lean (~100 kB).",
    ],
    comparisonTable: {
      title: "CSR vs. SSR vs. SSG vs. React Server Components (RSC)",
      headers: ["Strategy", "Where HTML Renders", "Client JS Sent", "Best For"],
      rows: [
        ["CSR", "Browser (after JS loads)", "Full app bundle", "Private heavy canvas/editor tools"],
        ["SSR", "Server per request", "Full page hydration JS", "Dynamic personalized pages needing SEO/fast LCP"],
        ["SSG / ISR", "Build time / background", "Page hydration JS", "Blogs, marketing landing pages, docs"],
        ["RSC (App Router)", "Server (streamed payload)", "Zero JS for server components!", "Data-heavy dashboards & study portals"],
      ],
    },
    codeOrTrace: {
      title: "Correct HTTP Cache-Control Strategy for Web Deployments",
      lang: "TEXT",
      code: `# 1. Hashed JS/CSS bundles (app.a8f31c.js) -> Safe to cache forever!
Cache-Control: public, max-age=31536000, immutable

# 2. HTML entry / dynamic API responses -> Revalidate with ETag
Cache-Control: public, max-age=0, must-revalidate
ETag: "v42-9c8a1f"   --> Server returns 304 Not Modified (0-byte body) if unchanged`,
    },
    followUps: [
      {
        question: "What causes Cumulative Layout Shift (CLS) and how do you eliminate it?",
        answer: "Images, ads, or web fonts loading late without reserved dimensions push existing content down while the user tries to click. Fix by setting explicit `width`/`height` (or CSS `aspect-ratio`), reserving skeleton space, and using `font-display: swap`.",
      },
      {
        question: "How does `ETag` save bandwidth even when `max-age=0`?",
        answer: "The browser sends `If-None-Match: <etag>`. If the resource hasn't changed on the server, the server replies `304 Not Modified` with an empty body so the browser reuses its cached copy.",
      },
    ],
  },
};
