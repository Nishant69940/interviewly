/**
 * Real Hybrid NLP & Speech Delivery Analytics Engine
 * - TF-IDF + Cosine Similarity (vector-space semantic alignment)
 * - Per-Key-Point Concept Coverage Breakdown (hit / partial / missed)
 * - Speech Delivery Metrics (filler words, hedging, WPM pace, technical density)
 * - Word-Level Annotated Transcript Segments (for inline green/amber UI highlighting)
 */

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "have", "were", "been", "when", "what",
  "which", "where", "their", "there", "about", "would", "could", "should", "into", "only",
  "than", "then", "also", "more", "most", "some", "such", "does", "make", "between", "explain",
  "concrete", "example", "production", "systems", "using", "used", "over", "they", "them",
  "your", "each", "both", "will", "while", "because", "through", "are", "was", "not", "but",
  "can", "you", "all", "any", "its", "how", "why", "who", "our", "out", "very", "just", "has",
  "had", "one", "two", "use", "uses", "way", "like", "being", "does", "into", "onto", "per",
]);

export const FILLER_PHRASES = [
  "you know",
  "i mean",
  "sort of",
  "kind of",
  "i guess",
  "basically",
  "actually",
  "literally",
  "honestly",
  "maybe",
  "probably",
  "stuff",
  "things",
  "um",
  "uh",
  "umm",
  "uhh",
  "er",
  "hmm",
];

export const TECHNICAL_VOCAB_SIGNALS = new Set([
  "acid", "bcnf", "1nf", "2nf", "3nf", "index", "btree", "b+tree", "hash", "mvcc", "wal",
  "phantom", "dirty", "isolation", "serializable", "deadlock", "2pl", "lock", "mutex",
  "semaphore", "spinlock", "thread", "process", "stack", "heap", "tlb", "paging", "thrashing",
  "inode", "cow", "fork", "context", "scheduling", "quantum", "preemptive", "starvation",
  "tcp", "udp", "quic", "http", "https", "tls", "ecdhe", "aes", "dns", "ttl", "rwnd", "cwnd",
  "aimd", "syn", "ack", "fin", "time_wait", "rest", "grpc", "websocket", "idempotent", "proxy",
  "cdn", "shard", "sharding", "replica", "cap", "consistent", "hashing", "encapsulation",
  "abstraction", "polymorphism", "vtable", "vptr", "composition", "inheritance", "solid",
  "srp", "ocp", "lsp", "isp", "dip", "factory", "strategy", "observer", "singleton", "raii",
  "gc", "destructor", "virtual", "amortized", "heapify", "dijkstra", "bellman", "bfs", "dfs",
  "trie", "radix", "avl", "knapsack", "memoization", "tabulation", "greedy", "collision",
  "chaining", "probing", "closure", "lexical", "microtask", "macrotask", "promise", "event",
  "loop", "reconciliation", "fiber", "key", "reflow", "repaint", "composite", "transform",
  "xss", "csrf", "cors", "httponly", "samesite", "csp", "lcp", "inp", "cls", "etag", "ssr",
  "csr", "rsc", "hydration", "debounce", "throttle", "latency", "throughput", "overhead",
  "complexity", "memory", "disk", "cache", "bottleneck", "trade-off", "tradeoff",
  "b+", "tree", "leaf", "node", "nodes", "fan-out", "scan", "scans", "query", "range",
  "key", "table", "schema", "sql", "join", "graph", "queue", "array", "pointer", "packet",
  "socket", "buffer", "kernel", "frame", "page", "segment", "state", "hook", "dom", "render",
  "cookie", "token", "jwt", "bcrypt", "rbac", "normalization", "concurrency", "serializability",
]);

export function stemToken(word: string): string {
  const w = word.toLowerCase();
  if (w.length <= 4) return w;
  return w
    .replace(/(ization|ational|fulness|ousness|iveness)$/i, "")
    .replace(/(ing|tion|sion|ment|ness|able|ible|ies|ied|ed|es|ly)$/i, (m) =>
      m === "ies" || m === "ied" ? "y" : ""
    );
}

export function tokenizeContent(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+.#/_-\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

export function computeTfIdfCosine(docA: string, docB: string): number {
  const tokensA = tokenizeContent(docA).map(stemToken);
  const tokensB = tokenizeContent(docB).map(stemToken);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const tfA = new Map<string, number>();
  const tfB = new Map<string, number>();
  for (const t of tokensA) tfA.set(t, (tfA.get(t) ?? 0) + 1);
  for (const t of tokensB) tfB.set(t, (tfB.get(t) ?? 0) + 1);

  const vocab = new Set([...tfA.keys(), ...tfB.keys()]);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const term of vocab) {
    const a = (tfA.get(term) ?? 0) / tokensA.length;
    const b = (tfB.get(term) ?? 0) / tokensB.length;
    // Domain-weighted IDF boost for known CS terms
    const weight = TECHNICAL_VOCAB_SIGNALS.has(term) ? 1.85 : 1.0;
    const wa = a * weight;
    const wb = b * weight;
    dot += wa * wb;
    normA += wa * wa;
    normB += wb * wb;
  }

  if (normA === 0 || normB === 0) return 0;
  return Number((dot / (Math.sqrt(normA) * Math.sqrt(normB))).toFixed(3));
}

export interface KeyPointCoverage {
  keyPoint: string;
  status: "hit" | "partial" | "missed";
  matchedTerms: string[];
  coverageRatio: number;
}

export function evaluateConceptCoverage(
  answerText: string,
  keyPoints: string[]
): KeyPointCoverage[] {
  const answerRawTokens = tokenizeContent(answerText);
  const answerStemSet = new Set(answerRawTokens.map(stemToken));

  return keyPoints.map((kp) => {
    const kpTokens = tokenizeContent(kp);
    if (kpTokens.length === 0) {
      return { keyPoint: kp, status: "missed", matchedTerms: [], coverageRatio: 0 };
    }
    const uniqueKp = Array.from(new Set(kpTokens));
    const matchedTerms = uniqueKp.filter((t) => answerStemSet.has(stemToken(t)));
    const ratio = matchedTerms.length / uniqueKp.length;

    const status: "hit" | "partial" | "missed" =
      ratio >= 0.45 || matchedTerms.length >= 3
        ? "hit"
        : ratio >= 0.2 || matchedTerms.length >= 1
        ? "partial"
        : "missed";

    return {
      keyPoint: kp,
      status,
      matchedTerms: matchedTerms.slice(0, 5),
      coverageRatio: Number(ratio.toFixed(2)),
    };
  });
}

export interface DeliveryMetrics {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  fillerCount: number;
  fillersFound: { phrase: string; count: number }[];
  technicalTermCount: number;
  technicalDensityPct: number;
  estimatedWpm: number | null;
  paceLabel: "Concise" | "Ideal" | "Verbose" | "Too Brief";
}

export function analyzeDelivery(answerText: string, durationSec?: number): DeliveryMetrics {
  const trimmed = answerText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  const avgWordsPerSentence = wordCount > 0 ? Math.round(wordCount / sentenceCount) : 0;

  const lower = trimmed.toLowerCase();
  const fillersFound: { phrase: string; count: number }[] = [];
  let fillerCount = 0;

  for (const phrase of FILLER_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      fillersFound.push({ phrase, count: matches.length });
    }
  }

  const contentTokens = tokenizeContent(trimmed);
  const techMatches = new Set(
    contentTokens.filter(
      (t) => TECHNICAL_VOCAB_SIGNALS.has(t) || TECHNICAL_VOCAB_SIGNALS.has(stemToken(t))
    )
  );
  const technicalTermCount = techMatches.size;
  const technicalDensityPct =
    wordCount > 0 ? Math.min(100, Math.round((technicalTermCount / Math.max(8, wordCount)) * 100)) : 0;

  const estimatedWpm =
    durationSec && durationSec >= 5 && wordCount > 0
      ? Math.round((wordCount / durationSec) * 60)
      : null;

  const paceLabel: DeliveryMetrics["paceLabel"] =
    wordCount < 15
      ? "Too Brief"
      : wordCount <= 45
      ? "Concise"
      : wordCount <= 140
      ? "Ideal"
      : "Verbose";

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    fillerCount,
    fillersFound,
    technicalTermCount,
    technicalDensityPct,
    estimatedWpm,
    paceLabel,
  };
}

export interface TranscriptSegment {
  text: string;
  kind: "plain" | "concept" | "filler";
}

/**
 * Splits a candidate answer into annotated spans for inline green/amber highlighting
 * inside Reports and Practice feedback.
 */
export function annotateTranscript(
  answerText: string,
  keyPoints: string[]
): TranscriptSegment[] {
  if (!answerText.trim()) return [];
  const kpStems = new Set(tokenizeContent(keyPoints.join(" ")).map(stemToken));
  const fillerSingleSet = new Set(FILLER_PHRASES.filter((p) => !p.includes(" ")));

  // Split preserving whitespace & punctuation cleanly
  const parts = answerText.split(/(\s+)/);
  return parts.map((part) => {
    if (!part.trim()) return { text: part, kind: "plain" };
    const clean = part.toLowerCase().replace(/^[^a-z0-9+]+|[^a-z0-9+]+$/gi, "");
    if (!clean) return { text: part, kind: "plain" };

    if (fillerSingleSet.has(clean)) {
      return { text: part, kind: "filler" };
    }
    const stemmed = stemToken(clean);
    if (
      (clean.length >= 3 && kpStems.has(stemmed)) ||
      TECHNICAL_VOCAB_SIGNALS.has(clean)
    ) {
      return { text: part, kind: "concept" };
    }
    return { text: part, kind: "plain" };
  });
}
