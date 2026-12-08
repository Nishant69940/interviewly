"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Volume2, VolumeX, WifiOff, MessageSquare } from "lucide-react";
import { analyzeDelivery } from "@/lib/nlp-analytics";

interface TurnData {
  id: string;
  turnIndex: number;
  isFollowUp: boolean;
  questionText: string;
}

interface CompletedTurn {
  turnIndex: number;
  isFollowUp: boolean;
  questionText: string;
  answerText: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DEFAULT_WAVE = Array(16).fill(18);

export function LiveInterviewRoom({
  sessionId,
  subjectName,
  targetRole,
  endsAtIso,
  initialTurn,
  initialHistory = [],
  isResumed,
  answeredCount,
}: {
  sessionId: string;
  subjectName: string;
  targetRole: string;
  endsAtIso: string;
  initialTurn: TurnData;
  initialHistory?: CompletedTurn[];
  isResumed: boolean;
  answeredCount: number;
}) {
  const router = useRouter();
  const [turn, setTurn] = useState<TurnData>(initialTurn);
  const [history, setHistory] = useState<CompletedTurn[]>(initialHistory);
  const [answeredCountState, setAnsweredCountState] = useState(answeredCount);
  const [transcript, setTranscript] = useState("");
  const [inputMode, setInputMode] = useState<"VOICE" | "TEXT" | "MIXED">("TEXT");
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [offline, setOffline] = useState(false);
  const [showResumeBanner, setShowResumeBanner] = useState(isResumed);
  const [showEndModal, setShowEndModal] = useState(false);
  const [timeOver, setTimeOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [turnStartedAt, setTurnStartedAt] = useState<number>(() => Date.now());
  const [waveBars, setWaveBars] = useState<number[]>(DEFAULT_WAVE);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.floor((new Date(endsAtIso).getTime() - Date.now()) / 1000))
  );

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const draftKey = `interviewly_draft_${sessionId}_${turn.id}`;

  const stopWaveform = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    audioStreamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setWaveBars(DEFAULT_WAVE);
  }, []);

  const startWaveform = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);

      const animate = () => {
        analyser.getByteFrequencyData(bins);
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const val = bins[i] ?? 0;
          bars.push(Math.max(14, Math.min(100, Math.round((val / 255) * 100))));
        }
        setWaveBars(bars);
        rafRef.current = requestAnimationFrame(animate);
      };
      animate();
    } catch {
      // Waveform is optional visual feedback; SpeechRecognition handles mic errors cleanly
    }
  }, []);

  useEffect(() => () => stopWaveform(), [stopWaveform]);

  // Restore saved local draft on turn change / refresh
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) setTranscript(saved);
    } catch {}
    setTurnStartedAt(Date.now());
  }, [draftKey]);

  // Persist draft locally for offline / refresh safety
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, transcript);
    } catch {}
  }, [draftKey, transcript]);

  // Detect SpeechRecognition support & online/offline status
  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
    setOffline(!navigator.onLine);
    const onOff = () => setOffline(true);
    const onOn = () => setOffline(false);
    window.addEventListener("offline", onOff);
    window.addEventListener("online", onOn);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowEndModal(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("offline", onOff);
      window.removeEventListener("online", onOn);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const speakQuestion = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.96;
    window.speechSynthesis.speak(u);
  }, []);

  useEffect(() => {
    if (autoSpeak && turn.questionText) {
      speakQuestion(turn.questionText);
    }
  }, [autoSpeak, turn.id, turn.questionText, speakQuestion]);

  const finalizeSession = useCallback(
    async (reason: "ENDED_EARLY" | "TIMED_OUT") => {
      recognitionRef.current?.stop();
      stopWaveform();
      setListening(false);
      setEvaluating(true);
      try {
        await fetch(`/api/mocks/${sessionId}/end`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason,
            turnId: turn.id,
            draftText: transcript,
          }),
        });
        try {
          localStorage.removeItem(draftKey);
        } catch {}
        if (reason === "ENDED_EARLY") {
          router.push(`/reports/${sessionId}`);
        }
      } catch {
        setOffline(true);
        setErrorMsg("Could not reach server to finish interview. Your draft is saved locally.");
      } finally {
        setEvaluating(false);
      }
    },
    [sessionId, turn.id, transcript, draftKey, router, stopWaveform]
  );

  // Server-authoritative countdown timer
  useEffect(() => {
    const endsMs = new Date(endsAtIso).getTime();
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((endsMs - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0 && !timeOver) {
        setTimeOver(true);
        clearInterval(timer);
        finalizeSession("TIMED_OUT");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAtIso, timeOver, finalizeSession]);

  function toggleRecording() {
    if (listening) {
      recognitionRef.current?.stop();
      stopWaveform();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setSpeechSupported(false);
      return;
    }

    setMicBlocked(false);
    setErrorMsg("");
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";

    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + " ";
      }
      setTranscript(combined.trim());
      setInputMode((prev) => (prev === "TEXT" ? "VOICE" : "MIXED"));
    };

    rec.onerror = (event) => {
      setListening(false);
      stopWaveform();
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicBlocked(true);
      } else {
        setErrorMsg(`Voice input paused (${event.error}). You can continue by typing.`);
      }
    };

    rec.onend = () => {
      setListening(false);
      stopWaveform();
    };
    recognitionRef.current = rec;
    rec.start();
    startWaveform();
    setListening(true);
  }

  async function handleSend() {
    if (!transcript.trim()) {
      setErrorMsg("Speak or type an answer before sending.");
      return;
    }
    recognitionRef.current?.stop();
    stopWaveform();
    setListening(false);
    setEvaluating(true);
    setErrorMsg("");

    const submittedAnswer = transcript.trim();

    try {
      const res = await fetch(`/api/mocks/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnId: turn.id,
          answerText: submittedAnswer,
          inputMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit answer.");
        return;
      }
      try {
        localStorage.removeItem(draftKey);
      } catch {}

      if (data.completed) {
        router.push(`/reports/${sessionId}`);
        return;
      }

      if (data.nextTurn) {
        setHistory((prev) => [
          ...prev,
          {
            turnIndex: turn.turnIndex,
            isFollowUp: turn.isFollowUp,
            questionText: turn.questionText,
            answerText: submittedAnswer,
          },
        ]);
        setAnsweredCountState((c) => c + 1);
        setTurn(data.nextTurn);
        setTranscript("");
        setInputMode("TEXT");
        setShowResumeBanner(false);
      }
    } catch {
      setOffline(true);
      setErrorMsg("Connection lost. Your transcript draft is saved safely on this device.");
    } finally {
      setEvaluating(false);
    }
  }

  // Real-time NLP Delivery Telemetry
  const liveTelemetry = useMemo(() => {
    const elapsedSec = Math.max(1, Math.floor((Date.now() - turnStartedAt) / 1000));
    return analyzeDelivery(transcript, elapsedSec);
  }, [transcript, turnStartedAt]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-h-screen bg-[#F5F3EE] flex flex-col justify-between">
      {/* Minimal Distraction-Free Header */}
      <header className="sticky top-0 z-20 border-b border-[#151B18]/[0.09] bg-[#F5F3EE]/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-5 md:px-16 h-[68px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="shrink-0">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#0D4A38" />
              <rect x="10.5" y="7" width="3" height="10" rx="1.5" fill="#FFFFFF" />
            </svg>
            <span className="text-[14px] md:text-[15px] font-semibold text-[#141916] truncate">
              {subjectName} · {targetRole}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              title="Toggle automatic voice readout of new interviewer questions"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                autoSpeak ? "chip-editorial-active" : "chip-editorial"
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Auto-read {autoSpeak ? "ON" : "OFF"}</span>
            </button>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECE9E1] border border-[#141916]/[0.12]">
              <span
                className={`w-2 h-2 rounded-full ${
                  secondsLeft <= 60 ? "bg-[#B42318]" : "bg-[#113D2E]"
                }`}
              />
              <span className="font-mono text-[14px] font-semibold text-[#141916] tabular-nums">
                {mm}:{ss}
              </span>
              <span className="hidden md:inline text-[12px] text-[#4C544F]">left</span>
            </div>

            <button
              type="button"
              onClick={() => setShowEndModal(true)}
              className="btn-editorial-danger px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer"
            >
              End interview
            </button>
          </div>
        </div>
      </header>

      {/* Focused Conversational Canvas */}
      <main className="flex-1 max-w-[860px] w-full mx-auto px-5 py-8 md:py-10 flex flex-col gap-6">
        {/* Numbered 5-Step Studio Timeline */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center flex-1 max-w-[440px]">
            {[1, 2, 3, 4, 5].map((step, idx) => {
              const done = step < turn.turnIndex;
              const active = step === turn.turnIndex;
              return (
                <div key={step} className={`flex items-center ${idx < 4 ? "flex-1" : ""}`}>
                  <div
                    className={`w-7 h-7 rounded-full font-mono text-[11.5px] font-semibold flex items-center justify-center shrink-0 transition-all ${
                      active
                        ? "bg-[#113D2E] text-[#F5F3EE] shadow-[0_0_0_4px_rgba(17,61,46,0.14)]"
                        : done
                        ? "bg-[#E4EEE9] text-[#113D2E] border border-[#113D2E]/30"
                        : "bg-[#FCFBFA] text-[#6B756F] border border-[#141916]/[0.14]"
                    }`}
                  >
                    {done ? "✓" : step}
                  </div>
                  {idx < 4 ? (
                    <div
                      className={`h-[1.5px] flex-1 mx-1.5 transition-colors ${
                        done ? "bg-[#113D2E]/50" : "bg-[#141916]/[0.12]"
                      }`}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
          <span className="font-mono text-[11.5px] font-semibold text-[#4C544F] tabular-nums shrink-0">
            TURN {turn.turnIndex} OF 5
          </span>
        </div>

        {/* Status Banners */}
        {showResumeBanner ? (
          <div className="p-4 rounded-lg bg-[#E4EEE9] border border-[#113D2E] flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px] text-[#141916]">
              <strong className="text-[#113D2E]">Session resumed:</strong> Question {turn.turnIndex} of 5. The countdown timer continued running while you were away.
            </div>
            <button
              type="button"
              onClick={() => setShowResumeBanner(false)}
              className="px-3.5 py-1.5 rounded bg-[#113D2E] text-white text-[13px] font-semibold cursor-pointer"
            >
              Continue
            </button>
          </div>
        ) : null}

        {offline ? (
          <div role="alert" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#B91C1C] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[14px] text-[#B91C1C]">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>Connection lost — your transcript draft is saved locally on this device.</span>
            </div>
            <button
              type="button"
              onClick={() => setOffline(!navigator.onLine)}
              className="px-3.5 py-1.5 rounded bg-[#111614] text-white text-[13px] font-semibold cursor-pointer"
            >
              Retry connection
            </button>
          </div>
        ) : null}

        {micBlocked ? (
          <div role="alert" className="p-4 rounded-lg bg-[#FEF2F2] border border-[#B91C1C] flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px] text-[#141916]">
              <strong className="text-[#B91C1C]">Mic blocked:</strong> Microphone access is denied in browser settings. Continue by typing below or allow mic access.
            </div>
            <button
              type="button"
              onClick={() => setMicBlocked(false)}
              className="px-3.5 py-1.5 rounded bg-[#113D2E] text-white text-[13px] font-semibold cursor-pointer"
            >
              Switch to typing
            </button>
          </div>
        ) : null}

        {!speechSupported ? (
          <div className="p-4 rounded-lg bg-[#F8F1E7] border border-[#F59E0B] text-[14px] text-[#9E5316]">
            <strong>Speech unsupported in this browser:</strong> Voice recognition works best in Chrome. Text mode is active—type your answer below.
          </div>
        ) : null}

        {/* Previous Conversational Turns (Dialogue History) */}
        {history.length > 0 && !timeOver ? (
          <details className="rounded-xl border border-[#141916]/[0.12] bg-[#FCFBFA]">
            <summary className="px-5 py-3.5 cursor-pointer list-none flex items-center justify-between gap-3 text-[13px] font-semibold text-[#4C544F]">
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#113D2E]" />
                <span>Previous conversation transcript ({history.length} answered turn{history.length === 1 ? "" : "s"})</span>
              </span>
              <span className="font-mono text-[11px] text-[#113D2E]">Toggle thread ↕</span>
            </summary>
            <div className="px-5 pb-5 pt-2 border-t border-[#141916]/[0.09] flex flex-col gap-4 max-h-[260px] overflow-y-auto">
              {history.map((h) => (
                <div key={h.turnIndex} className="flex flex-col gap-2">
                  <div className="p-3.5 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12]">
                    <div className="font-mono text-[10px] font-semibold text-[#4C544F] mb-1">
                      INTERVIEWER · Q{h.turnIndex} {h.isFollowUp ? "(FOLLOW-UP)" : ""}
                    </div>
                    <p className="text-[13px] text-[#141916] leading-relaxed">{h.questionText}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white border border-[#113D2E]/30 ml-6">
                    <div className="font-mono text-[10px] font-semibold text-[#113D2E] mb-1">
                      YOUR ANSWER
                    </div>
                    <p className="text-[13px] text-[#4C544F] leading-relaxed">{h.answerText}</p>
                  </div>
                </div>
              ))}
            </div>
          </details>
        ) : null}

        {timeOver ? (
          <div className="p-8 rounded-xl bg-[#ECE9E1]/65 border-[1.5px] border-[#111614] flex flex-col gap-4">
            <div className="font-mono text-[12px] font-semibold text-[#141916]">TIME OVER · 00:00</div>
            <h1 className="text-[24px] font-semibold text-[#141916]">
              Time is up. Your completed answers have been submitted for rubric scoring.
            </h1>
            <button
              type="button"
              onClick={() => router.push(`/reports/${sessionId}`)}
              className="btn-editorial-primary px-6 py-3 rounded-full text-[14px] font-medium w-fit cursor-pointer"
            >
              View scored report →
            </button>
          </div>
        ) : (
          <>
            {/* Question Header + Hear Again */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[14px] font-semibold text-[#141916]">
                  Question {turn.turnIndex} of 5
                </span>
                {turn.isFollowUp ? (
                  <span className="font-mono px-2.5 py-1 rounded bg-[#E4EEE9] text-[#113D2E] text-[11px] font-semibold tracking-wider">
                    ADAPTIVE FOLLOW-UP
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => speakQuestion(turn.questionText)}
                className="btn-editorial-secondary inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#113D2E]" />
                <span>Hear again</span>
              </button>
            </div>

            {/* Active AI Question Block */}
            <section className="p-7 md:p-9 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.12] flex flex-col gap-3 shadow-xs">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#113D2E]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#113D2E]" />
                <span>INTERVIEWER QUESTION</span>
              </div>
              <h1 className="font-editorial text-[26px] md:text-[32px] leading-[1.24] tracking-[-0.02em] text-[#141916]">
                {turn.questionText}
              </h1>
            </section>

            {/* Live Audio Waveform Strip when Recording */}
            {listening ? (
              <div className="px-5 py-3.5 rounded-xl bg-[#111614] text-white flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] animate-pulse" />
                  <span className="font-mono text-[12px] font-semibold text-[#E5F0EB]">
                    LIVE VOICE DICTATION ACTIVE
                  </span>
                </div>
                <div className="flex items-center gap-1 h-7" aria-hidden="true">
                  {waveBars.map((h, i) => (
                    <span
                      key={i}
                      className="w-1 rounded-full bg-[#6EE7B7] transition-all duration-75"
                      style={{ height: `${Math.max(4, Math.round((h / 100) * 26))}px` }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {/* Evaluating vs Editable Live Transcript */}
            {evaluating ? (
              <div className="p-6 rounded-xl bg-white border border-[#141916]/[0.12] flex flex-col gap-3">
                <div className="font-mono text-[12px] font-semibold text-[#113D2E]">
                  EVALUATING ANSWER &amp; SYNTHESIZING FOLLOW-UP...
                </div>
                <p className="text-[14px] text-[#4C544F]">
                  Scoring against the 4-axis rubric, verifying verbatim evidence, and preparing the next probe.
                </p>
                <div className="w-full h-1.5 rounded-full bg-[#CBD5CF] overflow-hidden">
                  <div className="w-2/3 h-full bg-[#113D2E] animate-pulse" />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-mono font-semibold text-[#4C544F]">
                    YOUR ANSWER (EDITABLE TRANSCRIPT)
                  </span>
                  <span className={`font-mono ${listening ? "font-semibold text-[#113D2E]" : "text-[#4C544F]"}`}>
                    {listening ? "● Listening (voice active)" : `Mode: ${inputMode}`}
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={transcript}
                  onChange={(e) => {
                    setTranscript(e.target.value);
                    setInputMode((prev) => (prev === "VOICE" ? "MIXED" : prev));
                  }}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && transcript.trim() && !evaluating) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Click 'Speak answer' to dictate with live waveform, or type your explanation directly here... (Cmd/Ctrl + Enter to send)"
                  className="p-5 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.16] focus:border-[#113D2E] shadow-xs text-[15px] md:text-[16px] leading-[1.7] text-[#141916] focus:outline-none transition-colors"
                />

                {/* Real-Time Delivery Telemetry Strip */}
                <div className="px-4 py-2.5 rounded-lg bg-[#ECE9E1]/60 border border-[#141916]/[0.12] flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[#4C544F]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span>
                      WORDS: <strong className="text-[#141916]">{liveTelemetry.wordCount}</strong>{" "}
                      ({liveTelemetry.paceLabel})
                    </span>
                    <span>
                      DOMAIN TERMS:{" "}
                      <strong className="text-[#113D2E]">{liveTelemetry.technicalTermCount}</strong>
                    </span>
                    <span>
                      FILLERS:{" "}
                      <strong
                        className={
                          liveTelemetry.fillerCount >= 3 ? "text-[#9E5316]" : "text-[#141916]"
                        }
                      >
                        {liveTelemetry.fillerCount}
                      </strong>
                      {liveTelemetry.fillersFound.length > 0
                        ? ` (${liveTelemetry.fillersFound.map((f) => f.phrase).slice(0, 3).join(", ")})`
                        : ""}
                    </span>
                  </div>
                  {liveTelemetry.estimatedWpm ? (
                    <span>
                      PACE: <strong className="text-[#141916]">{liveTelemetry.estimatedWpm} WPM</strong>
                    </span>
                  ) : null}
                </div>

                {errorMsg ? (
                  <div role="alert" className="text-[13px] font-medium text-[#B91C1C]">
                    {errorMsg}
                  </div>
                ) : null}
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Studio Controls Bar */}
      {!timeOver ? (
        <div className="sticky bottom-0 bg-[#F5F3EE]/92 backdrop-blur-md border-t border-[#141916]/[0.1] py-4 px-5">
          <div className="max-w-[860px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {speechSupported ? (
                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={evaluating}
                  className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-50 transition-all ${
                    listening
                      ? "bg-[#141916] text-white border border-[#141916] shadow-[0_0_0_4px_rgba(52,211,153,0.22),0_8px_20px_-6px_rgba(0,0,0,0.4)]"
                      : "btn-editorial-secondary"
                  }`}
                >
                  {listening ? (
                    <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                  ) : (
                    <Mic className="w-4 h-4 text-[#113D2E]" />
                  )}
                  <span>{listening ? "Stop recording" : "Speak answer"}</span>
                  {listening ? <MicOff className="w-3.5 h-3.5 opacity-75" /> : null}
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleSend}
              disabled={evaluating || !transcript.trim()}
              className="btn-editorial-primary inline-flex items-center gap-2.5 pl-6 pr-4 py-3 rounded-full text-[14.5px] font-medium cursor-pointer disabled:opacity-45"
            >
              <span>{turn.turnIndex === 5 ? "Finish & score" : "Send answer"}</span>
              <kbd className="hidden sm:inline-flex items-center font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/14 text-[#E4EEE9]">
                ⌘↵
              </kbd>
            </button>
          </div>
        </div>
      ) : null}

      {/* End Interview Confirmation Modal */}
      {showEndModal ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-5"
        >
          <div className="w-full max-w-[460px] bg-white border-[1.5px] border-[#B91C1C] rounded-xl p-7 flex flex-col gap-5">
            <div className="font-mono text-[12px] font-semibold text-[#B91C1C]">
              END INTERVIEW CONFIRMATION
            </div>
            <p className="text-[15px] leading-relaxed text-[#141916]">
              End this interview early? You have answered {answeredCountState} of 5 questions so far. Completed answers (and your current draft) will be scored, and this counts toward your daily limit.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="btn-editorial-secondary px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer"
              >
                Keep going
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEndModal(false);
                  finalizeSession("ENDED_EARLY");
                }}
                className="btn-editorial-danger-solid px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer"
              >
                End &amp; score answers
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
