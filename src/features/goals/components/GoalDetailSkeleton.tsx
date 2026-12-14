import { StatTileSkeleton } from '@/features/stats/components/StatTileSkeleton';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';

/** The goal page while the goal loads: title, four stat tiles and the calendar. */
export function GoalDetailSkeleton() {
  return (
    <LoadingRegion label="Loading goal">
      <Skeleton className="h-4 w-20" />
      <div className="mt-4 space-y-2">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <StatTileSkeleton key={key} />
        ))}
      </div>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mx-auto max-w-md space-y-3">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="aspect-[7/5] w-full" />
        </div>
      </div>
    </LoadingRegion>
  );
}
