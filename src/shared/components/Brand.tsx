import { cn } from '@/shared/utils/cn';

/** The app mark: an indigo tile with a check, next to the product name. */
interface BrandProps {
  className?: string;
  size?: 'md' | 'lg';
  /** White on a dark or saturated ground. */
  inverted?: boolean;
}

export function Brand({ className, size = 'md', inverted = false }: BrandProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 font-semibold tracking-tight',
        inverted ? 'text-white' : 'text-slate-900',
        size === 'lg' ? 'text-xl' : 'text-[17px]',
        className,
      )}
    >
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className={size === 'lg' ? 'size-9' : 'size-8'}
        focusable="false"
      >
        <rect
          width="32"
          height="32"
          rx="9"
          className={inverted ? 'fill-white' : 'fill-indigo-600'}
        />
        <path
          d="M9.5 16.5l4.5 4.5 8.5-9.5"
          fill="none"
          className={inverted ? 'stroke-indigo-600' : 'stroke-white'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Habit Tracker
    </div>
  );
}
