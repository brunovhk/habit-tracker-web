import { StatTileSkeleton } from '@/features/stats/components/StatTileSkeleton';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';

export function ChartSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
      <Skeleton className="h-3 w-3/5" />
    </div>
  );
}

/** The dashboard while its goals load: KPI tiles, the checklist and the two charts. */
export function DashboardSkeleton() {
  return (
    <LoadingRegion label="Loading your dashboard" className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <StatTileSkeleton key={key} />
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-4 space-y-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((key) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <Skeleton className="h-5 w-32" />
            <div className="mt-4">
              <ChartSkeleton />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
