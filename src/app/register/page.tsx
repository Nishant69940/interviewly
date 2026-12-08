"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#F5F3EE] grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-10">
        <div>
          <BrandMark href="/" />
        </div>

        <div className="w-full max-w-[420px] mx-auto my-12 flex flex-col gap-7 animate-enter">
          <div className="flex flex-col gap-2">
            <h1 className="font-editorial text-[38px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
              Create your account.
            </h1>
            <p className="text-[15px] text-[#4C544F]">
              Access all 42 CS &amp; LLD guides, 110 placement &amp; incident Q&amp;As, 12 live SQL labs, and timed mock rounds.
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
              <span className="text-[13px] font-medium text-[#141916]">Full name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Aarav Sharma, CSE '27"
                className="px-3.5 py-3 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#141916]">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="aarav.sharma@college.edu.in"
                className="px-3.5 py-3 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#141916]">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="At least 8 characters"
                className="px-3.5 py-3 rounded-md bg-[#FCFBFA] border border-[#141916]/[0.16] text-[14px] text-[#141916] focus:outline-none focus:border-[#113D2E]"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="btn-editorial-primary group mt-2 py-3 px-6 rounded-full text-[14.5px] font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? "Creating account..." : "Start practising"}</span>
              <span className="w-5 h-5 rounded-full bg-white/12 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </form>

          <div className="text-[14px] text-[#4C544F]">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#113D2E] hover:underline">
              Log in
            </Link>
          </div>
        </div>

        <div className="font-mono text-[11px] text-[#4C544F]">
          Practice feedback, not a hiring prediction.
        </div>
      </div>

      <div className="hidden lg:flex lg:col-span-6 bg-[#ECE9E1] border-l border-[#141916]/[0.1] p-14 items-center justify-center">
        <div className="max-w-[500px] flex flex-col gap-6">
          <figure className="rounded-xl overflow-hidden border border-[#141916]/[0.1] bg-[#EFECE6]">
            <img
              src="/images/monograph-plate.jpg"
              alt="Architectural B-Tree print illustration"
              className="w-full h-[340px] object-cover block"
            />
          </figure>
          <p className="font-editorial italic text-[20px] leading-snug text-[#141916]">
            &ldquo;Structured preparation across DBMS, OS, Networks, OOPs, DSA, and Frontend.&rdquo;
          </p>
        </div>
      </div>
    </main>
  );
}
