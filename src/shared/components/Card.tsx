import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

/** The one raised white surface of the app: a hairline border and a soft shadow. */
export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-card', className)}
      {...props}
    />
  );
}
