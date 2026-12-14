import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/shared/components/Card';
import { cn } from '@/shared/utils/cn';

interface StatTileProps {
  label: string;
  value: string;
  /** Context under the value, e.g. "of 3 goals". */
  hint?: string;
  icon: LucideIcon;
  /** `warm` marks an achievement (a streak): the only place the app uses the amber accent. */
  tone?: 'default' | 'warm';
}

export function StatTile({ label, value, hint, icon: Icon, tone = 'default' }: StatTileProps) {
  return (
    <div role="group" aria-label={label} className="min-w-0 p-4 sm:p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <Icon
          className={cn('size-4', tone === 'warm' ? 'text-amber-500' : 'text-slate-400')}
          aria-hidden="true"
        />
        {label}
      </div>
      <p className="tabular mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** Stat tiles in one card, split by hairlines, so the numbers read as a single summary. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Card
      className={cn(
        'grid grid-cols-2 divide-slate-200/80 sm:divide-x lg:grid-cols-4 [&>*]:border-slate-200/80 max-sm:[&>*:nth-child(even)]:border-l max-sm:[&>*:nth-child(n+3)]:border-t',
        className,
      )}
    >
      {children}
    </Card>
  );
}
