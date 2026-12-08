import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { EditorialReveal } from "@/components/EditorialReveal";
import { LandingInteractiveStudio } from "@/components/LandingInteractiveStudio";

const CURRICULUM_INDEX = [
  {
    num: "01",
    slug: "dbms",
    title: "Database Management",
    topics: "Normalization (1NF to BCNF), B+ Trees, ACID Isolation, 2PL Locking, Query Plans, Sharding",
    meta: "6 guides · 16 Q&As · 12 SQL labs",
  },
  {
    num: "02",
    slug: "os",
    title: "Operating Systems",
    topics: "Processes & Threads, Mutex vs Semaphores, Coffman Deadlocks, Virtual Memory, Scheduling, Inodes",
    meta: "6 guides · 16 Q&As",
  },
  {
    num: "03",
    slug: "cn",
    title: "Computer Networks",
    topics: "TCP Handshake, Congestion Control, DNS Caching, HTTP/2 & TLS 1.3, REST vs gRPC, Load Balancing",
    meta: "6 guides · 16 Q&As",
  },
  {
    num: "04",
    slug: "oops",
    title: "Object-Oriented Design",
    topics: "Encapsulation & Abstraction, Runtime Polymorphism, Composition, SOLID, Patterns, RAII & GC",
    meta: "6 guides · 16 Q&As",
  },
  {
    num: "05",
    slug: "dsa",
    title: "Data Structures & Algorithms",
    topics: "Hash Tables, Binary Heaps & Top-K, BFS/DFS Shortest Paths, Dynamic Programming, Tries, Amortization",
    meta: "6 guides · 16 Q&As",
  },
  {
    num: "06",
    slug: "frontend",
    title: "Frontend Engineering",
    topics: "Event Loop Microtasks, Closures, React Reconciliation, Browser Reflow, XSS/CSRF/CORS, Web Vitals",
    meta: "6 guides · 16 Q&As",
  },
  {
    num: "07",
    slug: "lld",
    title: "System Design (LLD)",
    topics: "Domain Modeling, Parking Lot & Elevator Strategy, Seat-Hold Concurrency, Rate Limiters, Ledgers & DLQs",
    meta: "6 guides · 14 Q&As · Machine Coding",
  },
];

const PRINCIPLES = [
  {
    index: "I",
    title: "Server-computed deterministic rubric",
    body: "Weighted arithmetic runs strictly on the server (0.40 Correctness + 0.25 Depth + 0.20 Relevance + 0.15 Clarity). Every evidence quote is substring-verified against your transcript.",
  },
  {
    index: "II",
    title: "Double-blind human validation workbench",
    body: "Two independent raters grade anonymized answers blindly under role isolation. Agreement metrics unlock only when both finish: Quadratic Weighted Kappa, Pearson r, MAE, and a 6×6 confusion heatmap.",
  },
  {
    index: "III",
    title: "Deliberately restrained scope",
    body: "No webcam emotion detection, no competitive leaderboards, and no opaque hiring predictions. Every report is labeled clearly as practice feedback for personal calibration.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#141916] flex flex-col">
      {/* Quiet Single-Line Editorial Header (68px) */}
      <header className="sticky top-0 z-30 bg-[#F5F3EE]/90 backdrop-blur-md border-b border-[#141916]/[0.1]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-12 h-[68px] flex items-center justify-between gap-6">
          <BrandMark href="/" />

          <nav className="hidden md:flex items-center gap-8 text-[14px] text-[#4C544F]" aria-label="Primary">
            <a href="#studio" className="hover:text-[#141916]">Interactive Lab</a>
            <a href="#curriculum" className="hover:text-[#141916]">Curriculum</a>
            <a href="#methodology" className="hover:text-[#141916]">Methodology</a>
          </nav>

          <div className="flex items-center gap-4 text-[14px] shrink-0">
            <Link href="/login" className="font-medium text-[#4C544F] hover:text-[#141916] whitespace-nowrap px-1">
              Log in
            </Link>
            <Link
              href="/register"
              className="btn-editorial-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13.5px] font-medium whitespace-nowrap"
            >
              <span>Start practising</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Asymmetric Print-Editorial Hero (Fits Cleanly Inside Initial Viewport) */}
        <section className="editorial-hero-bg">
          <div className="max-w-[1280px] mx-auto px-6 md:px-12 pt-12 pb-16 md:pt-16 md:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center animate-enter">
            <div className="lg:col-span-7 flex flex-col gap-7">
              <h1 className="font-editorial text-[48px] sm:text-[60px] lg:text-[72px] leading-[1.03] tracking-[-0.03em] text-[#141916] pb-1">
                Practise the <span className="italic text-[#113D2E]">technical room</span> before placements.
              </h1>

              <p className="text-[17px] md:text-[19px] leading-[1.65] text-[#4C544F] max-w-[46ch]">
                Structured voice and text mocks across six core CS subjects, live SQL query plans, and evidence-grounded rubric feedback.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/register"
                  className="btn-editorial-primary group inline-flex items-center gap-2.5 pl-6 pr-5 py-3 rounded-full text-[14.5px] font-medium whitespace-nowrap"
                >
                  <span>Start practising</span>
                  <span className="w-5 h-5 rounded-full bg-white/12 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
                <Link
                  href="/login"
                  className="btn-editorial-secondary inline-flex items-center gap-2 px-6 py-3 rounded-full text-[14.5px] font-medium whitespace-nowrap"
                >
                  <span>Try demo student</span>
                </Link>
              </div>
            </div>

            {/* Bespoke Print-Editorial Artwork Plate (No Fake Div Screenshots) */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <figure className="rounded-xl overflow-hidden border border-[#141916]/[0.11] bg-[#F5F3EE]">
                <img
                  src="/images/hero-plate.jpg"
                  alt="Minimalist architectural print illustration depicting concentric acoustic waves, an open notebook, and a balanced tree structure"
                  className="w-full h-[360px] sm:h-[440px] lg:h-[490px] object-cover object-center block"
                />
              </figure>
              <div className="flex items-center justify-between font-mono text-[11px] text-[#4C544F] px-0.5">
                <span>VOICE · RESUME GRILL · LIVE SQLITE PLANNER</span>
                <span>PRACTICE FEEDBACK ONLY</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Architectural Hairline Ledger (Zero Boxes) */}
        <section aria-label="Curriculum breadth" className="border-t border-[#141916]/[0.12]">
          <div className="max-w-[1280px] mx-auto px-6 md:px-12 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#141916]/[0.12]">
            {[
              { figure: "42", label: "Deep CS & LLD guides", detail: "Mechanics, matrices & code traces" },
              { figure: "110", label: "Placement & incident Q&As", detail: "Incl. 22 production debugging drills" },
              { figure: "12", label: "Live SQL & index labs", detail: "In-memory SQLite + EXPLAIN plan" },
              { figure: "4-axis", label: "Deterministic rubric", detail: "Verified quotes & WPM telemetry" },
            ].map((item) => (
              <div key={item.label} className="py-8 lg:py-10 lg:px-8 first:lg:pl-0 last:lg:pr-0 flex flex-col gap-1.5">
                <span className="font-editorial text-[42px] md:text-[48px] leading-none text-[#113D2E] tabular-nums">
                  {item.figure}
                </span>
                <span className="text-[15px] font-semibold text-[#141916] mt-1">{item.label}</span>
                <span className="text-[13px] text-[#4C544F]">{item.detail}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Live Interactive Studio Instrument (Clickable Right on Homepage) */}
        <section id="studio">
          <LandingInteractiveStudio />
        </section>

        {/* 4. Six Core Subjects — Stripe Press Editorial Index Ledger */}
        <section id="curriculum" className="max-w-[1280px] mx-auto px-6 md:px-12 py-24 md:py-32 flex flex-col gap-12">
          <EditorialReveal>
            <div className="flex flex-col gap-3 max-w-[640px]">
              <h2 className="font-editorial text-[36px] md:text-[48px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
                Seven tracks that decide campus technical rounds.
              </h2>
              <p className="text-[16px] leading-[1.68] text-[#4C544F]">
                Every subject pairs deep architectural reading notes and printable night-before cheat sheets with untimed drills and timed mock rounds.
              </p>
            </div>
          </EditorialReveal>

          <div className="border-t border-b border-[#141916]/[0.16] divide-y divide-[#141916]/[0.12]">
            {CURRICULUM_INDEX.map((sub, idx) => (
              <EditorialReveal key={sub.slug} delayMs={idx * 45}>
                <Link
                  href={`/prepare/${sub.slug}`}
                  className="group py-6 md:py-7 px-2 -mx-2 rounded-lg hover:bg-[#ECE9E1]/65 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline transition-colors"
                >
                  <span className="md:col-span-1 font-mono text-[12px] text-[#4C544F] tabular-nums">
                    {sub.num}
                  </span>
                  <h3 className="md:col-span-3 font-editorial text-[24px] md:text-[26px] leading-snug text-[#141916] group-hover:text-[#113D2E] transition-colors">
                    {sub.title}
                  </h3>
                  <p className="md:col-span-5 text-[14px] leading-relaxed text-[#4C544F]">
                    {sub.topics}
                  </p>
                  <div className="md:col-span-3 flex items-center md:justify-end justify-between gap-3 font-mono text-[12px] text-[#4C544F]">
                    <span>{sub.meta}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#113D2E] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </div>
                </Link>
              </EditorialReveal>
            ))}
          </div>
        </section>

        {/* 5. Editorial Monograph Spread: Artwork + Rigorous Principles */}
        <section id="methodology" className="border-t border-[#141916]/[0.12] bg-[#FCFBFA]">
          <div className="max-w-[1280px] mx-auto px-6 md:px-12 py-24 md:py-32 flex flex-col gap-16">
            <EditorialReveal>
              <figure className="rounded-xl overflow-hidden border border-[#141916]/[0.11] bg-[#EFECE6]">
                <img
                  src="/images/monograph-plate.jpg"
                  alt="Architectural linework print of a balanced B-Tree hierarchy with concentric calibration rings"
                  className="w-full h-[240px] sm:h-[340px] md:h-[420px] object-cover object-center block"
                />
              </figure>
            </EditorialReveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <EditorialReveal className="lg:col-span-5 flex flex-col gap-4">
                <h2 className="font-editorial text-[36px] md:text-[46px] leading-[1.08] tracking-[-0.025em] text-[#141916]">
                  Built on transparent math and deliberate restraint.
                </h2>
                <p className="text-[16px] leading-[1.7] text-[#4C544F]">
                  Interviewly treats technical preparation like a craft discipline. No black-box percentages, no gimmicks, and no fabricated feedback.
                </p>
                <div className="pt-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#113D2E] hover:underline"
                  >
                    <span>Explore the inter-rater study workbench</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </EditorialReveal>

              <div className="lg:col-span-7 border-t border-[#141916]/[0.14] divide-y divide-[#141916]/[0.12]">
                {PRINCIPLES.map((item, idx) => (
                  <EditorialReveal key={item.index} delayMs={idx * 70}>
                    <div className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                      <span className="sm:col-span-1 font-editorial italic text-[20px] text-[#113D2E]">
                        {item.index}.
                      </span>
                      <div className="sm:col-span-11 flex flex-col gap-2">
                        <h3 className="text-[17px] font-semibold text-[#141916]">{item.title}</h3>
                        <p className="text-[15px] leading-[1.7] text-[#4C544F]">{item.body}</p>
                      </div>
                    </div>
                  </EditorialReveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. Quiet Botanical Closing Band */}
        <section className="max-w-[1280px] mx-auto px-6 md:px-12 py-20 md:py-24">
          <EditorialReveal>
            <div className="editorial-evergreen-card rounded-2xl px-8 py-12 md:px-14 md:py-16 text-[#F5F3EE] flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <svg
                aria-hidden="true"
                viewBox="0 0 260 260"
                fill="none"
                className="pointer-events-none select-none absolute -top-12 -right-10 w-[250px] h-[250px] opacity-[0.13]"
              >
                <circle cx="170" cy="80" r="52" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="170" cy="80" r="88" stroke="#D5E6DF" strokeWidth="1" />
                <circle cx="170" cy="80" r="124" stroke="#D5E6DF" strokeWidth="1" />
                <line x1="170" y1="0" x2="170" y2="240" stroke="#D5E6DF" strokeWidth="0.8" />
                <line x1="40" y1="80" x2="260" y2="80" stroke="#D5E6DF" strokeWidth="0.8" />
                <circle cx="170" cy="80" r="4.5" fill="#D48A3B" />
              </svg>
              <div className="relative z-10 flex flex-col gap-3 max-w-[580px]">
                <h2 className="font-editorial text-[36px] md:text-[50px] leading-[1.06] tracking-[-0.025em]">
                  Walk into your placement round already calibrated.
                </h2>
                <p className="text-[16px] leading-relaxed text-[#D5E6DF]">
                  Start fresh with your own account, or sign in with the seeded student profile (
                  <span className="font-mono text-[13px] text-white">aarav.sharma@college.edu.in</span>) to inspect live sessions right away.
                </p>
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-3.5 shrink-0">
                <Link
                  href="/register"
                  className="btn-editorial-light group inline-flex items-center gap-2.5 pl-6 pr-5 py-3 rounded-full text-[14.5px] font-medium whitespace-nowrap"
                >
                  <span>Start practising</span>
                  <span className="w-5 h-5 rounded-full bg-[#113D2E]/10 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
                <Link
                  href="/login"
                  className="btn-editorial-ghost-light inline-flex items-center px-6 py-3 rounded-full text-[14.5px] font-medium whitespace-nowrap"
                >
                  Try demo student
                </Link>
              </div>
            </div>
          </EditorialReveal>
        </section>
      </main>

      {/* Quiet Editorial 4-Column Footer */}
      <footer className="bg-[#ECE9E1] border-t border-[#141916]/[0.12]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-12 pt-16 pb-12 flex flex-col gap-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <BrandMark href="/" size="lg" />
              <p className="text-[14px] leading-[1.7] text-[#4C544F] max-w-[340px]">
                A calm technical interview studio for computer science students preparing for core engineering rounds.
              </p>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-3">
              <div className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#141916]">
                STUDIO
              </div>
              <ul className="flex flex-col gap-2.5 text-[14px] text-[#4C544F]">
                <li><Link href="/prepare" className="hover:text-[#113D2E]">Study Guides</Link></li>
                <li><Link href="/prepare/cheatsheets" className="hover:text-[#113D2E]">Cheat Sheets</Link></li>
                <li><Link href="/practice" className="hover:text-[#113D2E]">Practice Bank</Link></li>
                <li><Link href="/sql-lab" className="hover:text-[#113D2E]">SQL Studio</Link></li>
                <li><Link href="/mock" className="hover:text-[#113D2E]">Mock Rounds</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-3">
              <div className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#141916]">
                CURRICULUM
              </div>
              <ul className="flex flex-col gap-2.5 text-[14px] text-[#4C544F]">
                <li><Link href="/prepare/dbms" className="hover:text-[#113D2E]">Database Management</Link></li>
                <li><Link href="/prepare/os" className="hover:text-[#113D2E]">Operating Systems</Link></li>
                <li><Link href="/prepare/cn" className="hover:text-[#113D2E]">Computer Networks</Link></li>
                <li><Link href="/prepare/oops" className="hover:text-[#113D2E]">Object-Oriented Design</Link></li>
                <li><Link href="/prepare/dsa" className="hover:text-[#113D2E]">DSA (Conceptual)</Link></li>
                <li><Link href="/prepare/frontend" className="hover:text-[#113D2E]">Frontend Engineering</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-3">
              <div className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#141916]">
                ACCOUNT
              </div>
              <ul className="flex flex-col gap-2.5 text-[14px] text-[#4C544F]">
                <li><Link href="/login" className="hover:text-[#113D2E]">Log in</Link></li>
                <li><Link href="/register" className="hover:text-[#113D2E]">Start practising</Link></li>
                <li><Link href="/admin/study" className="hover:text-[#113D2E]">Validation Study</Link></li>
                <li><a href="/api/health" className="hover:text-[#113D2E]">System Status</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-7 border-t border-[#141916]/[0.1] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13px] text-[#4C544F]">
            <span>© {new Date().getFullYear()} Interviewly.</span>
            <span className="font-mono text-[11px] text-[#4C544F]">
              Practice feedback, not a hiring prediction.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
