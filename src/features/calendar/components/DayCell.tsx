import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { formatDayLabel } from '@/shared/utils/calendar';
import { cn } from '@/shared/utils/cn';
import type { DayProgress } from '../utils/day-progress';

interface DayCellProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  day: string;
  progress: DayProgress;
  isToday: boolean;
  isSelected: boolean;
  isFuture: boolean;
  isLoading: boolean;
}

function describe(day: string, progress: DayProgress, isFuture: boolean, isLoading: boolean) {
  const label = formatDayLabel(day);
  if (isFuture) {
    return `${label}: upcoming`;
  }
  if (isLoading) {
    return `${label}: loading`;
  }
  if (progress.total === 0) {
    return `${label}: no goals yet`;
  }
  return `${label}: ${String(progress.done)} of ${String(progress.total)} goals checked in`;
}

/** One day of the month: its number and how many goals were checked in. */
export const DayCell = forwardRef<HTMLButtonElement, DayCellProps>(function DayCell(
  { day, progress, isToday, isSelected, isFuture, isLoading, className, ...props },
  ref,
) {
  const full = progress.total > 0 && progress.done === progress.total;
  const partial = progress.done > 0 && !full;

  return (
    <button
      ref={ref}
      type="button"
      aria-label={describe(day, progress, isFuture, isLoading)}
      aria-pressed={isSelected}
      data-progress={isFuture ? 'upcoming' : full ? 'full' : partial ? 'partial' : 'none'}
      className={cn(
        'tabular flex aspect-square w-full flex-col items-start justify-between rounded-lg p-1.5 text-left text-sm outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 sm:p-2',
        isFuture && 'border border-dashed border-slate-300 text-slate-500',
        !isFuture && !full && !partial && 'bg-slate-100 text-slate-600 hover:bg-slate-200/70',
        partial && 'bg-indigo-100 text-indigo-950 hover:bg-indigo-200/70',
        full && 'bg-indigo-600 text-white shadow-sm shadow-indigo-900/25 hover:bg-indigo-700',
        isLoading && 'animate-pulse motion-reduce:animate-none',
        isSelected && 'ring-2 ring-indigo-600 ring-offset-2',
        className,
      )}
      {...props}
    >
      <span className={cn('font-medium', isToday && 'underline decoration-2 underline-offset-4')}>
        {Number(day.slice(8))}
      </span>
      {!isFuture && progress.total > 0 && (
        <span className="text-xs">
          {progress.done}/{progress.total}
        </span>
      )}
    </button>
  );
});
