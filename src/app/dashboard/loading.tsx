import { EditorialSkeletonShell } from "@/components/EditorialSkeleton";

export default function DashboardLoading() {
  return (
    <EditorialSkeletonShell kickerWidth="w-40" titleWidth="w-96">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-7 h-[240px] rounded-2xl bg-[#113D2E]/15 border border-[#113D2E]/15 animate-pulse" />
        <div className="lg:col-span-5 h-[240px] rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[144px] rounded-2xl bg-[#FCFBFA] border border-[#141916]/[0.10] animate-pulse"
          />
        ))}
      </div>
    </EditorialSkeletonShell>
  );
}
