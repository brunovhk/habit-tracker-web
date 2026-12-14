import { Check } from 'lucide-react';
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Brand } from '@/shared/components/Brand';
import { OfflineBanner } from '@/shared/components/OfflineBanner';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { MAIN_CONTENT_ID, SkipLink } from '@/shared/components/SkipLink';
import { cn } from '@/shared/utils/cn';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DONE_DAYS = 5;

/** A purely decorative week of check-ins: it says what the app is for without showing data. */
function WeekStrip() {
  return (
    <ul aria-hidden="true" className="flex gap-2.5">
      {WEEK.map((day, index) => (
        <li
          key={index}
          className="flex flex-col items-center gap-2 text-xs font-medium text-indigo-100"
        >
          <span
            className={cn(
              'grid size-10 place-items-center rounded-full',
              index < DONE_DAYS
                ? 'bg-white text-indigo-600 shadow-raised'
                : 'border border-white/40 text-transparent',
            )}
          >
            <Check className="size-5" strokeWidth={3} />
          </span>
          {day}
        </li>
      ))}
    </ul>
  );
}

export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <SkipLink />
      <div className="absolute inset-x-0 top-0 z-10">
        <OfflineBanner />
      </div>
      <aside className="hidden flex-col justify-between bg-indigo-600 p-12 text-white lg:flex">
        <Brand inverted size="lg" />
        <div>
          <p className="max-w-xs text-4xl font-semibold tracking-tight text-balance">
            Small steps, every day.
          </p>
          <p className="mt-4 max-w-sm text-base text-indigo-50">
            Check in once a day and watch your streaks grow. A day off is just a fresh start.
          </p>
          <div className="mt-10">
            <WeekStrip />
          </div>
        </div>
        <span />
      </aside>
      <div className="flex flex-col items-center justify-center px-4 py-10">
        <Brand size="lg" className="mb-8 lg:hidden" />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-7 shadow-raised outline-none lg:border-0 lg:shadow-none"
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
    </div>
  );
}
