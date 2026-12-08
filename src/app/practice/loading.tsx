import { EditorialSkeletonShell } from "@/components/EditorialSkeleton";

export default function PracticeLoading() {
  return (
    <EditorialSkeletonShell kickerWidth="w-48" titleWidth="w-80">
      <div className="h-14 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-5 flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse"
            />
          ))}
        </div>
        <div className="lg:col-span-7 h-[520px] rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
      </div>
    </EditorialSkeletonShell>
  );
}
