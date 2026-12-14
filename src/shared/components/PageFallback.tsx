import { LoadingRegion, Skeleton } from './Skeleton';

/** Shown while a page's code downloads: the shape of a page, so the layout does not jump. */
export function PageFallback() {
  return (
    <LoadingRegion label="Loading page">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-6 h-48 rounded-2xl" />
    </LoadingRegion>
  );
}
