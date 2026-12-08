export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-[480px] p-7 rounded-xl border border-[#141916]/[0.09] bg-white flex flex-col gap-4">
        <div className="text-[12px] font-semibold tracking-[0.06em] text-[#525E58]">
          LOADING INTERVIEWLY...
        </div>
        <div className="flex flex-col gap-2.5 animate-pulse">
          <div className="w-2/3 h-3.5 rounded bg-[#DCE3DF]" />
          <div className="w-full h-3 rounded bg-[#ECE9E1]/65" />
          <div className="w-5/6 h-3 rounded bg-[#ECE9E1]/65" />
        </div>
        <div className="text-[12px] text-[#525E58]">Fetching your workspace cleanly...</div>
      </div>
    </div>
  );
}
