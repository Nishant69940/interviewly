"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mic, Upload, FileText, Sparkles, ArrowRight } from "lucide-react";
import type { ExtractedResumeProfile } from "@/lib/pdf-parser";

interface SubjectOption {
  id: string;
  slug: string;
  name: string;
}

export function MockSetupForm({
  subjects,
  initialSubjectSlug,
  initialStyle = "CORE_CS",
  initialResume,
  usedToday,
  dailyLimit,
}: {
  subjects: SubjectOption[];
  initialSubjectSlug?: string;
  initialStyle?: "CORE_CS" | "MIXED_PLACEMENT" | "RESUME_GRILL";
  initialResume: string;
  usedToday: number;
  dailyLimit: number;
}) {
  const router = useRouter();
  const initialSubject =
    subjects.find((s) => s.slug === initialSubjectSlug)?.id || subjects[0]?.id || "";

  const [interviewStyle, setInterviewStyle] = useState<"CORE_CS" | "MIXED_PLACEMENT" | "RESUME_GRILL">(initialStyle);
  const [subjectId, setSubjectId] = useState(initialSubject);
  const [targetRole, setTargetRole] = useState("SDE Intern (Backend / Full-Stack)");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [durationMin, setDurationMin] = useState<10 | 15 | 20>(15);
  const [resumeSnapshot, setResumeSnapshot] = useState(initialResume);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  // PDF Resume Parsing & Skill Detection state
  const [parsingResume, setParsingResume] = useState(false);
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeAnalysis, setResumeAnalysis] = useState<ExtractedResumeProfile | null>(null);
  const [resumeParseError, setResumeParseError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Live microphone test state
  const [micStatus, setMicStatus] = useState<"idle" | "testing" | "ready" | "blocked">("idle");
  const [micLevel, setMicLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  function stopMicTest() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(() => () => stopMicTest(), []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingResume(true);
    setResumeParseError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resume/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setResumeParseError(data.error || "Could not parse resume file.");
        return;
      }
      setResumeFileName(data.fileName || file.name);
      setResumeSnapshot(data.profile.rawText);
      setResumeAnalysis(data.profile);
      setInterviewStyle("RESUME_GRILL");
    } catch {
      setResumeParseError("Network error uploading resume.");
    } finally {
      setParsingResume(false);
    }
  }

  async function handleAnalyzeText() {
    if (resumeSnapshot.trim().length < 15) {
      setResumeParseError("Paste at least one project or tech stack line to analyze.");
      return;
    }
    setParsingResume(true);
    setResumeParseError("");
    try {
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: resumeSnapshot }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResumeParseError(data.error || "Could not analyze resume.");
        return;
      }
      setResumeAnalysis(data.profile);
    } catch {
      setResumeParseError("Network error analyzing resume.");
    } finally {
      setParsingResume(false);
    }
  }

  async function runMicTest() {
    stopMicTest();
    setMicStatus("testing");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      setMicStatus("ready");
      const started = Date.now();
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(8, Math.max(1, Math.round(avg / 11))));
        if (Date.now() - started < 4000) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          stopMicTest();
          ctx.close().catch(() => {});
        }
      };
      tick();
    } catch {
      setMicStatus("blocked");
      setMicLevel(0);
    }
  }

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    stopMicTest();
    setError("");
    if (interviewStyle === "RESUME_GRILL" && resumeSnapshot.trim().length < 20) {
      setError("Upload a PDF/TXT resume or paste your project summary to run a Grill My Resume round.");
      return;
    }
    setStarting(true);
    try {
      const res = await fetch("/api/mocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          targetRole,
          difficulty,
          durationMin,
          resumeSnapshot,
          interviewStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start mock interview.");
        return;
      }
      router.push(`/mock/${data.sessionId}/live`);
    } catch {
      setError("Network error starting interview.");
    } finally {
      setStarting(false);
    }
  }

  const limitReached = usedToday >= dailyLimit;
  const allDetectedSkills = resumeAnalysis
    ? [
        ...resumeAnalysis.skills.languages,
        ...resumeAnalysis.skills.databases,
        ...resumeAnalysis.skills.frameworks,
        ...resumeAnalysis.skills.systemsAndInfra,
      ]
    : [];

  return (
    <form onSubmit={handleStart} className="flex flex-col lg:flex-row gap-10 lg:gap-12 items-start">
      <div className="flex-1 w-full flex flex-col gap-7">
        <div className="flex flex-col gap-1.5">
          <div className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#113D2E]">
            MOCK SETUP · {usedToday} OF {dailyLimit} USED TODAY
          </div>
          <h1 className="font-editorial text-[36px] md:text-[44px] leading-[1.06] tracking-[-0.025em] text-[#141916]">
            Configure your mock interview
          </h1>
        </div>

        {limitReached ? (
          <div className="p-6 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.2] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#141916]">
                DAILY LIMIT REACHED ({usedToday} / {dailyLimit})
              </span>
              <span className="font-mono px-2.5 py-1 rounded-full bg-[#ECE9E1] text-[11px] font-semibold text-[#4C544F]">
                Resets 12:00 AM IST
              </span>
            </div>
            <p className="text-[14px] leading-relaxed text-[#4C544F]">
              You have completed all {dailyLimit} timed AI mock interviews for today. Review your reports or continue with untimed Practice questions.
            </p>
            <Link
              href="/practice"
              className="btn-editorial-primary px-5 py-2.5 rounded-full text-[13.5px] font-medium w-fit"
            >
              Go to untimed Practice →
            </Link>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="p-4 rounded-md bg-[#FEF2F2] border border-[#B91C1C] text-[14px] text-[#B91C1C]">
            Error: {error}
          </div>
        ) : null}

        {/* Quick 1-Click Placement Role Presets */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#424D47]">
            1-CLICK CAMPUS PLACEMENT PRESETS
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              {
                label: "SDE Intern Mixed Round",
                style: "MIXED_PLACEMENT" as const,
                slug: "dbms",
                role: "SDE Intern (Mixed CS)",
                diff: "MEDIUM" as const,
                dur: 15 as const,
              },
              {
                label: "Backend Systems (DBMS + OS + CN)",
                style: "MIXED_PLACEMENT" as const,
                slug: "os",
                role: "Backend Engineer Intern",
                diff: "HARD" as const,
                dur: 20 as const,
              },
              {
                label: "Frontend & Web SDE",
                style: "CORE_CS" as const,
                slug: "frontend",
                role: "Frontend SDE Intern",
                diff: "MEDIUM" as const,
                dur: 15 as const,
              },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setInterviewStyle(p.style);
                  const found = subjects.find((s) => s.slug === p.slug);
                  if (found) setSubjectId(found.id);
                  setTargetRole(p.role);
                  setDifficulty(p.diff);
                  setDurationMin(p.dur);
                }}
                className="chip-editorial px-4 py-2 text-[13px] font-medium cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Interview Format: Core CS vs Mixed Placement vs Grill My Resume */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[14px] font-semibold text-[#141916]">1. Interview round format</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setInterviewStyle("CORE_CS")}
              className={`p-4 rounded-xl text-left cursor-pointer flex flex-col gap-1 ${
                interviewStyle === "CORE_CS" ? "choice-card-active" : "choice-card"
              }`}
            >
              <span
                className={`text-[14px] font-semibold ${
                  interviewStyle === "CORE_CS" ? "text-[#113D2E]" : "text-[#141916]"
                }`}
              >
                Single-Subject Deep Dive
              </span>
              <span className="text-[12px] text-[#4C544F] leading-relaxed">
                Focused 5-turn round + follow-ups in one chosen CS subject.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInterviewStyle("MIXED_PLACEMENT")}
              className={`p-4 rounded-xl text-left cursor-pointer flex flex-col gap-1 ${
                interviewStyle === "MIXED_PLACEMENT" ? "choice-card-active" : "choice-card"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[14px] font-semibold ${
                    interviewStyle === "MIXED_PLACEMENT" ? "text-[#113D2E]" : "text-[#141916]"
                  }`}
                >
                  Mixed Placement Round
                </span>
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-full bg-[#113D2E] text-[#F7F5F0] font-semibold whitespace-nowrap shrink-0">
                  7 TRACKS
                </span>
              </div>
              <span className="text-[12px] text-[#4C544F] leading-relaxed">
                Rotates across DBMS, OS, CN, OOPs, DSA &amp; LLD like a real campus round.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInterviewStyle("RESUME_GRILL")}
              className={`p-4 rounded-xl text-left cursor-pointer flex flex-col gap-1 ${
                interviewStyle === "RESUME_GRILL" ? "choice-card-active" : "choice-card"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[14px] font-semibold ${
                    interviewStyle === "RESUME_GRILL" ? "text-[#113D2E]" : "text-[#141916]"
                  }`}
                >
                  Grill My Resume
                </span>
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-full bg-[#9E5316] text-white font-semibold whitespace-nowrap shrink-0">
                  PDF
                </span>
              </div>
              <span className="text-[12px] text-[#4C544F] leading-relaxed">
                Extracts your PDF stack &amp; projects and grills architectural trade-offs.
              </span>
            </button>
          </div>
        </div>

        {/* 2. Subject */}
        <div className="flex flex-col gap-2.5">
          <span className="text-[14px] font-semibold text-[#141916]">
            2. {interviewStyle === "RESUME_GRILL" ? "Primary CS / LLD anchor subject" : "Subject (7 CS & LLD tracks)"}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {subjects.map((s) => {
              const active = subjectId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubjectId(s.id)}
                  className={`py-3 px-4 rounded-xl text-[13.5px] cursor-pointer ${
                    active
                      ? "choice-card-active font-semibold text-[#113D2E]"
                      : "choice-card font-medium text-[#141916]"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Role & 4. Difficulty */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <label className="flex flex-col gap-2">
            <span className="text-[14px] font-semibold text-[#141916]">3. Target role</span>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              required
              className="px-4 py-3 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.15] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
            />
          </label>
          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-semibold text-[#141916]">4. Difficulty level</span>
            <div className="segmented-track grid grid-cols-3 gap-1">
              {(["EASY", "MEDIUM", "HARD"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`py-2.5 text-[13.5px] cursor-pointer ${
                    difficulty === lvl ? "segmented-option-active" : "segmented-option"
                  }`}
                >
                  {lvl[0] + lvl.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 5. Duration */}
        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold text-[#141916]">5. Duration</span>
          <div className="segmented-track grid grid-cols-3 gap-1 max-w-[360px]">
            {([10, 15, 20] as const).map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMin(mins)}
                className={`py-2.5 text-[13.5px] cursor-pointer tabular-nums ${
                  durationMin === mins ? "segmented-option-active" : "segmented-option"
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>

        {/* 6. Real PDF Resume Upload & Intelligence Preview */}
        <div className="p-5 rounded-xl bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[14px] font-semibold text-[#141916]">
              6. Resume PDF upload or summary (powers tailored project grilling)
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={parsingResume}
                className="btn-editorial-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{parsingResume ? "Extracting..." : "Upload .PDF / .TXT"}</span>
              </button>
              <button
                type="button"
                onClick={handleAnalyzeText}
                disabled={parsingResume}
                className="btn-editorial-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Detect stack</span>
              </button>
            </div>
          </div>

          {resumeFileName ? (
            <div className="inline-flex items-center gap-2 text-[12px] font-mono text-[#113D2E] font-semibold">
              <FileText className="w-3.5 h-3.5" />
              <span>Parsed: {resumeFileName}</span>
            </div>
          ) : null}

          {resumeParseError ? (
            <div role="alert" className="p-3 rounded-md bg-[#FEF2F2] border border-[#B91C1C] text-[13px] text-[#B91C1C]">
              {resumeParseError}
            </div>
          ) : null}

          <textarea
            rows={4}
            value={resumeSnapshot}
            onChange={(e) => setResumeSnapshot(e.target.value)}
            placeholder="Upload your .PDF resume above or paste your branch, projects, and tech stack..."
            className="p-3.5 rounded-lg bg-white border border-[#141916]/[0.12] text-[14px] leading-relaxed text-[#141916] focus:outline-none focus:border-[#113D2E]"
          />

          {/* Live Extracted Skill & Tailored Question Preview */}
          {resumeAnalysis ? (
            <div className="p-4 rounded-lg bg-white border border-[#113D2E] flex flex-col gap-3">
              <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E]">
                RESUME SIGNALS DETECTED ({allDetectedSkills.length} TECHNOLOGIES ·{" "}
                {resumeAnalysis.tailoredQuestions.length} TAILORED PROBES READY)
              </div>
              {allDetectedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {allDetectedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="font-mono px-2.5 py-1 rounded bg-[#E4EEE9] text-[#113D2E] text-[12px] font-semibold"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              ) : null}
              {resumeAnalysis.tailoredQuestions[0] ? (
                <div className="pt-2 border-t border-[#141916]/[0.09] text-[13px] text-[#4C544F]">
                  <strong className="text-[#141916]">Sample tailored opener:</strong>{" "}
                  &ldquo;{resumeAnalysis.tailoredQuestions[0].prompt}&rdquo;
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Right Column: Mic Test + Disclosures + Start */}
      <div className="w-full lg:w-[420px] shrink-0 flex flex-col gap-6 lg:sticky lg:top-[96px]">
        <div className="p-6 rounded-xl bg-[#ECE9E1]/65 border border-[#141916]/[0.12] flex flex-col gap-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-mono font-semibold text-[#141916] tracking-[0.04em]">MICROPHONE TEST</span>
            <span
              className={`font-semibold text-[13px] ${
                micStatus === "blocked"
                  ? "text-[#B91C1C]"
                  : micStatus === "ready"
                  ? "text-[#113D2E]"
                  : "text-[#4C544F]"
              }`}
            >
              {micStatus === "ready"
                ? "Mic ready"
                : micStatus === "blocked"
                ? "Mic blocked — typing works"
                : micStatus === "testing"
                ? "Checking..."
                : "Not tested yet"}
            </span>
          </div>
          <div className="flex items-end gap-1.5 h-7">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
              <div
                key={bar}
                className={`w-4 rounded-sm transition-all ${
                  bar <= micLevel ? "bg-[#113D2E]" : "bg-[#CBD5CF]"
                }`}
                style={{ height: `${8 + bar * 2.5}px` }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={runMicTest}
            className="btn-editorial-secondary inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full text-[13.5px] font-medium cursor-pointer"
          >
            <Mic className="w-4 h-4 text-[#113D2E]" />
            <span>{micStatus === "ready" ? "Test microphone again" : "Test microphone"}</span>
          </button>
        </div>

        <div className="p-6 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col gap-3">
          <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#4C544F]">
            WHAT THIS ROUND MEASURES
          </div>
          <ul className="text-[14px] leading-[1.65] text-[#141916] flex flex-col gap-2">
            <li>• Up to 5 conversational turns with adaptive follow-up probing.</li>
            <li>• Live speech telemetry: speaking pace (WPM), filler words, and technical density.</li>
            <li>• Deterministic 4-axis rubric with word-level annotated evidence highlighting.</li>
            <li>• Countdown timer is server-authoritative and survives refreshes cleanly.</li>
          </ul>
        </div>

        <button
          type="submit"
          disabled={starting || limitReached}
          className="btn-editorial-primary group py-3.5 px-6 rounded-full text-[15px] font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
        >
          <span>
            {starting
              ? "Preparing interview..."
              : interviewStyle === "RESUME_GRILL"
              ? "Start Grill My Resume round"
              : interviewStyle === "MIXED_PLACEMENT"
              ? "Start Mixed Placement round"
              : "Start timed interview"}
          </span>
          <span className="w-5 h-5 rounded-full bg-white/14 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </form>
  );
}
