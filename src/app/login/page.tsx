"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

const DEMO_PROFILES = [
  { label: "Student", name: "Aarav Sharma", email: "aarav.sharma@college.edu.in" },
  { label: "Admin / Rater A", name: "Dr. Meera Iyer", email: "meera.iyer@college.edu.in" },
  { label: "Rater B", name: "Prof. V. Deshmukh", email: "v.deshmukh@college.edu.in" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("aarav.sharma@college.edu.in");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not log in.");
        return;
      }
      if (data.user?.role === "ADMIN") {
        router.push("/admin/questions");
      } else if (data.user?.role === "RATER") {
        router.push("/admin/study/rate");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#F5F3EE] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-10">
        <div>
          <BrandMark href="/" />
        </div>

        <div className="w-full max-w-[420px] mx-auto my-12 flex flex-col gap-7 animate-enter">
          <div className="flex flex-col gap-2">
            <h1 className="font-editorial text-[38px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
              Sign in to the studio.
            </h1>
            <p className="text-[15px] text-[#4C544F]">
              Resume your core CS study guides, SQL challenges, and timed mock rounds.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#B42318]/40 text-[13px] text-[#B42318]"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#141916]">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="px-3.5 py-3 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
                placeholder="aarav.sharma@college.edu.in"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#141916]">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="px-3.5 py-3 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
                placeholder="••••••••"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="btn-editorial-primary group mt-2 py-3 px-6 rounded-full text-[14.5px] font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? "Signing in..." : "Log in"}</span>
              <span className="w-5 h-5 rounded-full bg-white/12 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </form>

          {/* 1-Click Demo Role Switcher */}
          <div className="pt-5 border-t border-[#141916]/[0.12] flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-[12px] text-[#4C544F]">
              <span className="font-medium text-[#141916]">Seeded demo profiles</span>
              <span className="font-mono text-[11px]">pw: password123</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DEMO_PROFILES.map((p) => {
                const selected = email === p.email;
                return (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => {
                      setEmail(p.email);
                      setPassword("password123");
                    }}
                    className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[#113D2E] bg-[#E4EEE9]"
                        : "border-[#141916]/[0.12] bg-[#FCFBFA] hover:border-[#141916]/40"
                    }`}
                  >
                    <div className="font-mono text-[10px] font-semibold text-[#113D2E]">{p.label}</div>
                    <div className="text-[12px] font-medium text-[#141916] truncate mt-0.5">{p.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-[14px] text-[#4C544F]">
            New to Interviewly?{" "}
            <Link href="/register" className="font-semibold text-[#113D2E] hover:underline">
              Create an account
            </Link>
          </div>
        </div>

        <div className="font-mono text-[11px] text-[#4C544F]">
          Practice feedback, not a hiring prediction.
        </div>
      </div>

      {/* Right Editorial Artwork Plate */}
      <div className="hidden lg:flex lg:col-span-6 bg-[#ECE9E1] border-l border-[#141916]/[0.1] p-14 items-center justify-center">
        <div className="max-w-[440px] flex flex-col gap-5">
          <figure className="rounded-xl overflow-hidden border border-[#141916]/[0.1] bg-[#F5F3EE]">
            <img
              src="/images/hero-plate.jpg"
              alt="Minimalist architectural print illustration"
              className="w-full h-[520px] object-cover block"
            />
          </figure>
          <p className="font-editorial italic text-[20px] leading-snug text-[#141916]">
            &ldquo;Calm rehearsal turns technical interviews from guesswork into deliberate calibration.&rdquo;
          </p>
        </div>
      </div>
    </main>
  );
}
