import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

/**
 * Bulk CSV import for Admin Question Bank.
 * Expected format (one per line, header optional):
 * subject_slug,difficulty,prompt,model_answer,key_point_1|key_point_2
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const csvText = typeof body?.csv === "string" ? body.csv : "";
  if (!csvText.trim()) {
    return NextResponse.json({ error: "Paste at least one CSV row to import." }, { status: 400 });
  }

  const subjects = await prisma.subject.findMany();
  const slugToId = new Map(subjects.map((s) => [s.slug.toLowerCase(), s.id]));

  const lines = csvText
    .split(/\r?\n/)
    .map((l: string) => l.trim())
    .filter(Boolean);

  let imported = 0;
  const skipped: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.toLowerCase().startsWith("subject_slug")) continue;

    // Parse simple quoted or unquoted CSV row into 5 fields
    const cols = parseCsvLine(line);
    if (cols.length < 5) {
      skipped.push(`Row ${i + 1}: expected 5 columns`);
      continue;
    }

    const [rawSlug, rawDiff, prompt, modelAnswer, rawPoints] = cols;
    const subjectId = slugToId.get(rawSlug.trim().toLowerCase());
    const diff = rawDiff.trim().toUpperCase();
    if (!subjectId || !["EASY", "MEDIUM", "HARD"].includes(diff)) {
      skipped.push(`Row ${i + 1}: invalid subject "${rawSlug}" or difficulty "${rawDiff}"`);
      continue;
    }
    if (prompt.trim().length < 10 || modelAnswer.trim().length < 10) {
      skipped.push(`Row ${i + 1}: prompt and model answer must be at least 10 chars`);
      continue;
    }

    const keyPoints = rawPoints
      .split("|")
      .map((p) => p.trim())
      .filter(Boolean);

    await prisma.question.create({
      data: {
        subjectId,
        difficulty: diff,
        prompt: prompt.trim(),
        modelAnswer: modelAnswer.trim(),
        keyPointsJson: JSON.stringify(keyPoints.length > 0 ? keyPoints : ["Core definition"]),
      },
    });
    imported += 1;
  }

  return NextResponse.json({ imported, skipped });
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}
