import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

/** A grey placeholder block. It pulses, except for people who asked for reduced motion. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-lg bg-slate-200/80 motion-reduce:animate-none',
        className,
      )}
    />
  );
}

interface LoadingRegionProps {
  /** Announced to screen readers, e.g. "Loading goals". */
  label: string;
  className?: string;
  children: ReactNode;
}

/** Wraps skeletons so assistive technology hears one "loading" message instead of nothing. */
export function LoadingRegion({ label, className, children }: LoadingRegionProps) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
