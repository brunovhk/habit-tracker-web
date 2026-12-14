import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonth } from '@/shared/utils/calendar';

interface MonthNavProps {
  /** The month shown, `YYYY-MM`. */
  month: string;
  /** The earliest and latest month that can be shown. */
  min: string;
  max: string;
  onChange: (month: string) => void;
}

const BUTTON =
  'rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40 disabled:hover:bg-transparent';

/** The month name with previous and next buttons. */
export function MonthNav({ month, min, max, onChange }: MonthNavProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold" aria-live="polite">
        {formatMonthLabel(month)}
      </h2>
      <div className="flex gap-1">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= min}
          onClick={() => {
            onChange(shiftMonth(month, -1));
          }}
          className={BUTTON}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next month"
          disabled={month >= max}
          onClick={() => {
            onChange(shiftMonth(month, 1));
          }}
          className={BUTTON}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
