import { Skeleton } from '@/shared/components/Skeleton';

/** Same footprint as `GoalCard`, so the list does not jump when goals arrive. */
export function GoalCardSkeleton() {
  return (
    <li className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
    </li>
  );
}
