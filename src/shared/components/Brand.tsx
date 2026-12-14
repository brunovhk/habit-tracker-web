import { cn } from '@/shared/utils/cn';

/** The app mark: an indigo tile with a check, next to the product name. */
// 4 x 4 grid of days: 5 units each, 1.2 apart, centred in the 32-unit tile.
const DAYS = [0, 1, 2, 3].flatMap((row) =>
  [0, 1, 2, 3].map((col) => ({ x: 5.2 + col * 6.2, y: 5.2 + row * 6.2 })),
);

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
        {/* A month of days, faint, with today's check drawn over it. */}
        {DAYS.map(({ x, y }) => (
          <rect
            key={`${String(x)}-${String(y)}`}
            x={x}
            y={y}
            width="5"
            height="5"
            rx="1.3"
            className={inverted ? 'fill-indigo-600' : 'fill-white'}
            fillOpacity="0.2"
          />
        ))}
        <path
          d="M8.5 17l5.2 5.2L23.6 10"
          fill="none"
          className={inverted ? 'stroke-indigo-600' : 'stroke-white'}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="24"
          cy="9.6"
          r="2.7"
          className={inverted ? 'stroke-white' : 'stroke-indigo-600'}
          fill="#fbbf24"
          strokeWidth="1.2"
        />
      </svg>
      Habit Tracker
    </div>
  );
}
