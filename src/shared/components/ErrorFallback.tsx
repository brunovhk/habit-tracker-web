import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';

interface ErrorFallbackProps {
  /** Re-renders the part of the app that failed. */
  onRetry: () => void;
  /** Where "Go to dashboard" leads; a full page load, so a broken app state is dropped. */
  homeHref?: string;
  className?: string;
  /** Replaces the default explanation. */
  description?: string;
  /** Replaces "Try again". */
  retryLabel?: string;
}

/** What people see when a screen crashes: a plain explanation and a way out. */
export function ErrorFallback({
  onRetry,
  homeHref = '/',
  className,
  description = 'This page hit an unexpected problem. Your data is safe. Try again, or go back to the dashboard.',
  retryLabel = 'Try again',
}: ErrorFallbackProps) {
  return (
    <div role="alert" className={className ?? 'flex min-h-[50vh] items-center justify-center p-6'}>
      <div className="max-w-sm text-center">
        <TriangleAlert className="mx-auto size-10 text-amber-500" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={onRetry}>{retryLabel}</Button>
          <a
            href={homeHref}
            className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Go to dashboard
          </a>
        </div>
      </div>
    </div>
  );
}
