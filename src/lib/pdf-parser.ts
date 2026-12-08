import { inflateSync } from "node:zlib";

export interface ExtractedResumeProfile {
  rawText: string;
  skills: {
    languages: string[];
    databases: string[];
    frameworks: string[];
    systemsAndInfra: string[];
  };
  projectSnippets: string[];
  tailoredQuestions: {
    topicTitle: string;
    prompt: string;
    keyPoints: string[];
  }[];
}

const SKILL_CATALOG = {
  languages: [
    "C++", "C", "Java", "Python", "TypeScript", "JavaScript", "Go", "Rust", "SQL", "Kotlin", "Swift",
  ],
  databases: [
    "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "DynamoDB", "Firebase", "Oracle", "Cassandra", "Prisma",
  ],
  frameworks: [
    "React", "Next.js", "Node.js", "Express", "Spring Boot", "Django", "FastAPI", "Flask", "Tailwind", "GraphQL", "Flutter",
  ],
  systemsAndInfra: [
    "Docker", "Kubernetes", "AWS", "GCP", "Nginx", "Kafka", "RabbitMQ", "Git", "Linux", "WebSockets", "gRPC", "REST", "CI/CD", "Vercel",
  ],
};

function decodePdfLiteralString(str: string): string {
  return str
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractTextFromPdfContentStream(content: string): string {
  const chunks: string[] = [];
  // Match BT ... ET text blocks
  const btBlocks = content.match(/BT[\s\S]*?ET/g) || [content];
  for (const block of btBlocks) {
    // 1. Direct literal strings: (Hello) Tj
    const tjMatches = block.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
    for (const m of tjMatches) {
      chunks.push(decodePdfLiteralString(m[1]));
    }
    // 2. Array text operators: [(Hel) -12 (lo)] TJ
    const arrMatches = block.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
    for (const m of arrMatches) {
      const inner = m[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
      let line = "";
      for (const s of inner) {
        line += decodePdfLiteralString(s[1]);
      }
      if (line.trim()) chunks.push(line);
    }
  }
  return chunks.join(" ");
}

/**
 * Dependency-free binary PDF text extractor using Node's built-in zlib.
 * Handles both uncompressed and FlateDecode-compressed PDF streams cleanly.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const rawLatin1 = buffer.toString("latin1");
  if (!rawLatin1.startsWith("%PDF")) {
    // Plain text / markdown upload
    return buffer.toString("utf8").replace(/\0/g, "").trim();
  }

  const collected: string[] = [];

  // 1. Try direct uncompressed text blocks
  const direct = extractTextFromPdfContentStream(rawLatin1);
  if (direct.trim().length > 20) collected.push(direct);

  // 2. Decompress all FlateDecode streams via built-in node:zlib
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(rawLatin1)) !== null) {
    const streamBytes = Buffer.from(match[1], "latin1");
    try {
      const inflated = inflateSync(streamBytes).toString("latin1");
      const text = extractTextFromPdfContentStream(inflated);
      if (text.trim().length > 2) {
        collected.push(text);
      }
    } catch {
      // Not a zlib stream (e.g., font/image stream) — skip safely
    }
  }

  const joined = collected
    .join("\n")
    .replace(/[^\x20-\x7E\n\r\t–—•·]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return joined.slice(0, 6000);
}

function matchCatalog(text: string, list: string[]): string[] {
  const found: string[] = [];
  for (const item of list) {
    const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex =
      item === "C++"
        ? /\bc\+\+/i
        : item === "C"
        ? /(?:^|[\s,(/])C(?:[\s,)/]|$)/
        : new RegExp(`\\b${escaped}\\b`, "i");
    if (regex.test(text)) found.push(item);
  }
  return found;
}

export function analyzeResumeText(rawText: string): ExtractedResumeProfile {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  const skills = {
    languages: matchCatalog(cleaned, SKILL_CATALOG.languages),
    databases: matchCatalog(cleaned, SKILL_CATALOG.databases),
    frameworks: matchCatalog(cleaned, SKILL_CATALOG.frameworks),
    systemsAndInfra: matchCatalog(cleaned, SKILL_CATALOG.systemsAndInfra),
  };

  // Extract likely project / engineering highlight sentences
  const lines = cleaned
    .split(/[\n•]|(?<=\.)\s+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 25 && l.length <= 240);

  const projectSnippets = lines
    .filter((l) =>
      /\b(built|developed|designed|engineered|implemented|created|project|portal|system|api|platform|engine|app|dashboard)\b/i.test(
        l
      )
    )
    .slice(0, 4);

  const tailoredQuestions: ExtractedResumeProfile["tailoredQuestions"] = [];

  // Tailor questions to detected stack & projects
  if (skills.databases.length > 0) {
    const primaryDb = skills.databases[0];
    const altDb = primaryDb === "MongoDB" ? "PostgreSQL" : "MongoDB";
    tailoredQuestions.push({
      topicTitle: `Resume · ${primaryDb} Architecture`,
      prompt: `Your resume highlights ${primaryDb}. Why did you choose ${primaryDb} over ${altDb} for your project, and how would you prevent slow queries or race conditions if traffic grew 50×?`,
      keyPoints: [
        `Justifies ${primaryDb} data model & consistency trade-offs vs ${altDb}`,
        "Mentions concrete indexing, query planning, or connection pooling",
        "Addresses concurrency / scaling bottlenecks under load",
      ],
    });
  }

  if (skills.frameworks.length > 0) {
    const fw = skills.frameworks[0];
    tailoredQuestions.push({
      topicTitle: `Resume · ${fw} Performance & Security`,
      prompt: `Walk me through a real technical trade-off you made using ${fw} in your project—specifically around state/data flow, authentication security, or latency bottlenecks.`,
      keyPoints: [
        `Explains concrete ${fw} architecture & rendering/request lifecycle`,
        "Covers auth/security hygiene (HttpOnly cookies, validation, RBAC)",
        "Identifies a real bottleneck and measurable fix",
      ],
    });
  }

  if (projectSnippets.length > 0) {
    const snippet = projectSnippets[0].slice(0, 110);
    tailoredQuestions.push({
      topicTitle: "Resume · Project Deep Dive",
      prompt: `Looking at your resume ("${snippet}..."): What is the single hardest failure mode or edge case in this system today, and how would you redesign it for production reliability?`,
      keyPoints: [
        "Identifies a concrete failure mode (network drop, concurrency, crash recovery)",
        "Proposes a practical architectural mitigation with trade-offs",
        "Shows ownership of actual implementation details",
      ],
    });
  }

  if (skills.systemsAndInfra.length > 0 || skills.languages.length > 0) {
    const tech = skills.systemsAndInfra[0] || skills.languages[0];
    tailoredQuestions.push({
      topicTitle: `Resume · ${tech} Internals`,
      prompt: `Since you list ${tech} on your resume, explain one subtle memory, concurrency, or networking pitfall engineers run into with ${tech} and how you debug it.`,
      keyPoints: [
        `Demonstrates under-the-hood understanding of ${tech}`,
        "Describes a concrete debugging or profiling workflow",
        "Explains trade-offs cleanly",
      ],
    });
  }

  return {
    rawText: cleaned,
    skills,
    projectSnippets,
    tailoredQuestions,
  };
}
