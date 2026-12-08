import { EditorialSkeletonShell } from "@/components/EditorialSkeleton";

export default function SqlLabLoading() {
  return (
    <EditorialSkeletonShell kickerWidth="w-56" titleWidth="w-96">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-4 flex flex-col gap-2.5">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse"
            />
          ))}
        </div>
        <div className="lg:col-span-8 flex flex-col gap-5">
          <div className="h-28 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
          <div className="h-[260px] rounded-2xl bg-[#141917]/90 border border-[#141916]/20 animate-pulse" />
          <div className="h-44 rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
        </div>
      </div>
    </EditorialSkeletonShell>
  );
}
