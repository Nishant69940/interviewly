import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { extractTextFromPdfBuffer, analyzeResumeText } from "@/lib/pdf-parser";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentType = req.headers.get("content-type") || "";

  try {
    let rawText = "";
    let sourceFileName = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: "Please attach a .pdf or .txt resume file." }, { status: 400 });
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: "Resume file must be under 4 MB." }, { status: 400 });
      }
      sourceFileName = file.name;
      const bytes = Buffer.from(await file.arrayBuffer());
      rawText = extractTextFromPdfBuffer(bytes);
      if (rawText.trim().length < 20) {
        return NextResponse.json(
          {
            error:
              "Could not extract readable text from this PDF (it may be a scanned image). Please upload a text-based PDF/TXT or paste your resume summary.",
          },
          { status: 422 }
        );
      }
    } else {
      const body = await req.json().catch(() => null);
      rawText = String(body?.resumeText || "").trim();
      if (rawText.length < 15) {
        return NextResponse.json(
          { error: "Provide at least 15 characters of resume text to analyze." },
          { status: 400 }
        );
      }
    }

    const profile = analyzeResumeText(rawText);
    return NextResponse.json({
      fileName: sourceFileName || null,
      profile,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse resume." },
      { status: 500 }
    );
  }
}
