import { LoadingRegion } from '@/shared/components/Skeleton';
import { GoalCardSkeleton } from './GoalCardSkeleton';

export function GoalsListSkeleton() {
  return (
    <LoadingRegion label="Loading goals">
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[0, 1, 2].map((key) => (
          <GoalCardSkeleton key={key} />
        ))}
      </ul>
    </LoadingRegion>
  );
}
