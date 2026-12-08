"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, Sparkles, Lock, LogOut, Check, FileText } from "lucide-react";

export function ProfileForm({
  initialName,
  email,
  initialResume,
}: {
  initialName: string;
  email: string;
  initialResume: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialName);
  const [resumeText, setResumeText] = useState(initialResume);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Inline PDF/Text resume extraction & skill detection
  const [parsing, setParsing] = useState(false);
  const [parsedFileName, setParsedFileName] = useState("");
  const [detectedSkills, setDetectedSkills] = useState<string[]>([]);
  const [parseError, setParseError] = useState("");

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [pwError, setPwError] = useState("");

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setParseError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/resume/parse", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || "Could not parse resume file.");
        return;
      }
      setResumeText(data.extractedText || "");
      setParsedFileName(file.name);
      const sk = data.profile?.skills;
      if (sk) {
        setDetectedSkills([
          ...(sk.languages || []),
          ...(sk.databases || []),
          ...(sk.frameworks || []),
          ...(sk.systemsAndInfra || []),
        ]);
      }
      setStatus("idle");
    } catch {
      setParseError("Network error while extracting resume.");
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDetectStack() {
    if (!resumeText.trim()) {
      setParseError("Paste a short project summary or upload a PDF first.");
      return;
    }
    setParsing(true);
    setParseError("");
    try {
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || "Could not analyze resume text.");
        return;
      }
      const sk = data.profile?.skills;
      if (sk) {
        setDetectedSkills([
          ...(sk.languages || []),
          ...(sk.databases || []),
          ...(sk.frameworks || []),
          ...(sk.systemsAndInfra || []),
        ]);
      }
    } catch {
      setParseError("Network error analyzing resume.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setErrorMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, resumeText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Could not save profile.");
        return;
      }
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
      setErrorMsg("Network error saving profile.");
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    if (newPassword.length < 8) {
      setPwStatus("error");
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwStatus("error");
      setPwError("New password and confirmation do not match.");
      return;
    }

    setPwStatus("saving");
    try {
      const res = await fetch("/api/profile/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwStatus("error");
        setPwError(data.error || "Could not update password.");
        return;
      }
      setPwStatus("saved");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPwStatus("error");
      setPwError("Network error updating password.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-7">
      {/* Sheet 1: Identity & Resume Context */}
      <form
        onSubmit={handleSave}
        className="bg-[#FCFBFA] border border-[#141916]/[0.12] rounded-2xl p-7 md:p-9 flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#141916]/[0.1]">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-editorial text-[26px] leading-snug text-[#141916]">
              Identity &amp; resume context
            </h2>
            <p className="text-[13.5px] text-[#4C544F]">
              Pre-fills Mock Setup and tailors project-defense interview probes.
            </p>
          </div>
          {status === "saved" ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-3 py-1 rounded-full bg-[#E4EEE9] text-[#113D2E]">
              <Check className="w-3.5 h-3.5" />
              <span>Saved</span>
            </span>
          ) : null}
        </div>

        {status === "error" ? (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#B42318]/35 text-[13.5px] text-[#B42318]"
          >
            Error: {errorMsg}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#141916]">Display name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (status === "saved") setStatus("idle");
              }}
              required
              className="px-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#141916]/[0.15] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E] transition-colors"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#141916]">Account email</span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#4C544F]">
                <Lock className="w-3 h-3" />
                <span>LOCKED</span>
              </span>
            </div>
            <div className="font-mono px-4 py-3 rounded-xl bg-[#ECE9E1]/65 border border-[#141916]/[0.1] text-[13.5px] text-[#4C544F] truncate">
              {email}
            </div>
          </div>
        </div>

        {/* Resume Upload & Summary Block */}
        <div className="flex flex-col gap-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-[#141916]">
                Saved resume summary
              </span>
              <span className="text-[12px] text-[#4C544F]">
                Upload a PDF or text resume, or write your branch, projects, and stack.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleResumeUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={parsing}
                className="btn-editorial-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5 text-[#113D2E]" />
                <span>{parsing ? "Extracting…" : "Upload PDF"}</span>
              </button>
              <button
                type="button"
                onClick={handleDetectStack}
                disabled={parsing}
                className="chip-editorial inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#113D2E]" />
                <span>Detect stack</span>
              </button>
            </div>
          </div>

          {parsedFileName ? (
            <div className="inline-flex items-center gap-2 font-mono text-[11.5px] text-[#113D2E] font-medium">
              <FileText className="w-3.5 h-3.5" />
              <span>Extracted from {parsedFileName} — click Save profile to store.</span>
            </div>
          ) : null}

          {parseError ? (
            <div role="alert" className="p-3 rounded-xl bg-[#FEF2F2] border border-[#B42318]/35 text-[12.5px] text-[#B42318]">
              {parseError}
            </div>
          ) : null}

          <textarea
            rows={5}
            value={resumeText}
            onChange={(e) => {
              setResumeText(e.target.value);
              if (status === "saved") setStatus("idle");
            }}
            placeholder="B.Tech CSE '27 (CGPA 8.6). Built CampusHire with Node.js, PostgreSQL (composite B-Tree indexing), Redis, and React..."
            className="px-4 py-3.5 rounded-xl bg-[#FFFFFF] border border-[#141916]/[0.15] text-[14px] leading-[1.68] text-[#141916] placeholder:text-[#7A847E] focus:outline-none focus:border-[#113D2E] transition-colors"
          />

          {detectedSkills.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="font-mono text-[10.5px] text-[#4C544F] mr-1">DETECTED STACK:</span>
              {detectedSkills.map((sk) => (
                <span
                  key={sk}
                  className="font-mono px-2.5 py-0.5 rounded-full bg-[#E4EEE9] text-[#113D2E] text-[11px] font-medium"
                >
                  {sk}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="pt-4 border-t border-[#141916]/[0.09] flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[11px] text-[#6B756F] tabular-nums">
            {resumeText.trim().length} characters
          </span>
          <button
            type="submit"
            disabled={status === "saving"}
            className="btn-editorial-primary px-6 py-2.5 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-60"
          >
            {status === "saving" ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>

      {/* Sheet 2: Security & Session Controls */}
      <form
        onSubmit={handlePasswordUpdate}
        className="bg-[#FCFBFA] border border-[#141916]/[0.12] rounded-2xl p-7 md:p-9 flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#141916]/[0.1]">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-editorial text-[26px] leading-snug text-[#141916]">
              Security &amp; session
            </h2>
            <p className="text-[13.5px] text-[#4C544F]">
              Rotate your account password or sign out of this browser session.
            </p>
          </div>
          {pwStatus === "saved" ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-3 py-1 rounded-full bg-[#E4EEE9] text-[#113D2E]">
              <Check className="w-3.5 h-3.5" />
              <span>Password updated</span>
            </span>
          ) : null}
        </div>

        {pwStatus === "error" ? (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#B42318]/35 text-[13.5px] text-[#B42318]"
          >
            Error: {pwError}
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-[#141916]">Current password</span>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            placeholder="Enter your current password"
            className="px-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#141916]/[0.15] text-[14px] text-[#141916] placeholder:text-[#7A847E] focus:outline-none focus:border-[#113D2E] transition-colors"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#141916]">New password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
              className="px-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#141916]/[0.15] text-[14px] text-[#141916] placeholder:text-[#7A847E] focus:outline-none focus:border-[#113D2E] transition-colors"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#141916]">Confirm new password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              placeholder="Re-enter new password"
              className="px-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#141916]/[0.15] text-[14px] text-[#141916] placeholder:text-[#7A847E] focus:outline-none focus:border-[#113D2E] transition-colors"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-[#141916]/[0.09] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className="btn-editorial-danger inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
          <button
            type="submit"
            disabled={pwStatus === "saving"}
            className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer disabled:opacity-60"
          >
            {pwStatus === "saving" ? "Updating…" : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
}
