import { Target } from 'lucide-react';
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { OfflineBanner } from '@/shared/components/OfflineBanner';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { MAIN_CONTENT_ID, SkipLink } from '@/shared/components/SkipLink';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <SkipLink />
      <div className="absolute inset-x-0 top-0">
        <OfflineBanner />
      </div>
      <div className="mb-6 flex items-center gap-2 text-xl font-semibold text-slate-900">
        <Target className="size-7 text-indigo-600" aria-hidden="true" />
        Habit Tracker
      </div>
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm outline-none"
      >
        <Suspense
          fallback={
            <LoadingRegion label="Loading page">
              <Skeleton className="h-40" />
            </LoadingRegion>
          }
        >
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
