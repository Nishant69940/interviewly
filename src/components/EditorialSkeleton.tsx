export function EditorialSkeletonShell({
  kickerWidth = "w-44",
  titleWidth = "w-80",
  children,
}: {
  kickerWidth?: string;
  titleWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F5F3EE] pb-24 md:pb-16">
      {/* Top nav skeleton matching CandidateNav height */}
      <div className="sticky top-0 z-20 bg-[#F5F3EE]/90 border-b border-[#141916]/[0.09]">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-14 h-[70px] flex items-center justify-between gap-4">
          <div className="h-6 w-32 rounded-full bg-[#E5E1D8] animate-pulse" />
          <div className="hidden md:flex items-center gap-2 p-1.5 rounded-full bg-[#EAE6DD]/85 border border-[#141916]/[0.06]">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-7 w-16 rounded-full bg-[#F5F3EE]/80 animate-pulse" />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-24 rounded-full bg-[#E5E1D8] animate-pulse" />
            <div className="h-9 w-36 rounded-full bg-[#E5E1D8] animate-pulse" />
          </div>
        </div>
      </div>

      <main className="max-w-[1440px] mx-auto px-5 md:px-20 py-10 md:py-12 flex flex-col gap-8">
        <div className="flex flex-col gap-2.5">
          <div className={`h-3.5 ${kickerWidth} rounded-full bg-[#E2DED4] animate-pulse`} />
          <div className={`h-10 ${titleWidth} max-w-full rounded-xl bg-[#E5E1D8] animate-pulse`} />
        </div>
        {children}
      </main>
    </div>
  );
}
