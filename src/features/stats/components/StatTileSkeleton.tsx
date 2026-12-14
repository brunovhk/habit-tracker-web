import { Skeleton } from '@/shared/components/Skeleton';

export function StatTileSkeleton() {
  return (
    <div className="p-4 sm:p-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-8 w-16" />
      <Skeleton className="mt-2 h-3 w-20" />
    </div>
  );
}
