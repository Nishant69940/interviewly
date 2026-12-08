import { EditorialSkeletonShell } from "@/components/EditorialSkeleton";

export default function ProgressLoading() {
  return (
    <EditorialSkeletonShell kickerWidth="w-44" titleWidth="w-80">
      <div className="flex flex-col lg:flex-row gap-7">
        <div className="flex-1 h-[320px] rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
        <div className="w-full lg:w-[480px] flex flex-col gap-5">
          <div className="h-[150px] rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
          <div className="h-[150px] rounded-xl bg-[#F8F1E7]/70 border border-[#D48A3B]/25 animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-4 h-[340px] rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
        <div className="lg:col-span-8 h-[340px] rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
      </div>
    </EditorialSkeletonShell>
  );
}
