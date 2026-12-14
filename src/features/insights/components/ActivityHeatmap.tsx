import { formatDayLabel, formatMonthLabel, weekdayOf } from '@/shared/utils/calendar';
import { cn } from '@/shared/utils/cn';
import { pluralize } from '@/shared/utils/format';
import type { DayActivity, MonthRate } from '../utils/insights';

interface ActivityHeatmapProps {
  /** Every day of the period, oldest first. */
  days: readonly string[];
  activity: ReadonlyMap<string, DayActivity>;
  months: readonly MonthRate[];
  checkIns: number;
}

const ROW_LABELS: Record<number, string> = { 1: 'Mon', 3: 'Wed', 5: 'Fri' };

/** From none (grey) to every goal done (dark indigo). */
function levelClass({ done, total }: DayActivity): string {
  if (total === 0) {
    return 'bg-slate-50 ring-1 ring-inset ring-slate-100';
  }
  if (done === 0) {
    return 'bg-slate-100';
  }
  if (done === total) {
    return 'bg-indigo-700';
  }
  return done / total < 0.5 ? 'bg-indigo-200' : 'bg-indigo-400';
}

/** One square per day, a column per week, shaded by the share of goals checked in. */
export function ActivityHeatmap({ days, activity, months, checkIns }: ActivityHeatmapProps) {
  const first = days[0];
  const offset = first === undefined ? 0 : weekdayOf(first);
  const weeks = Math.ceil((days.length + offset) / 7);
  const placed = days.map((day, index) => ({
    day,
    column: Math.floor((index + offset) / 7) + 1,
    row: ((index + offset) % 7) + 1,
  }));
  const monthStarts = placed.filter(({ day }) => day.endsWith('-01') || day === first);

  return (
    <figure>
      <div
        role="img"
        aria-label={`Activity heatmap: ${pluralize(checkIns, 'check-in')} in ${pluralize(months.length, 'month')}. The same numbers are in the table below.`}
        className="flex gap-2"
        style={{ maxWidth: `${String(weeks * 2.6 + 3)}rem` }}
      >
        <div
          className="mt-5 grid shrink-0 grid-rows-7 gap-0.5 text-xs text-slate-500"
          aria-hidden="true"
        >
          {Array.from({ length: 7 }, (_, row) => (
            <span key={row} className="flex items-center leading-none">
              {ROW_LABELS[row] ?? ''}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1" aria-hidden="true">
          <div
            className="grid gap-0.5 text-xs text-slate-500"
            style={{ gridTemplateColumns: `repeat(${String(weeks)}, minmax(0, 1fr))` }}
          >
            {monthStarts.map(({ day, column }) => (
              <span key={day} className="h-5 whitespace-nowrap" style={{ gridColumnStart: column }}>
                {formatMonthLabel(day.slice(0, 7)).slice(0, 3)}
              </span>
            ))}
          </div>
          <div
            className="grid gap-0.5"
            style={{
              gridTemplateColumns: `repeat(${String(weeks)}, minmax(0, 1fr))`,
              gridTemplateRows: 'repeat(7, auto)',
            }}
          >
            {placed.map(({ day, column, row }) => {
              const value = activity.get(day) ?? { done: 0, total: 0 };
              return (
                <span
                  key={day}
                  title={`${formatDayLabel(day)}: ${String(value.done)} of ${pluralize(value.total, 'goal')}`}
                  className={cn('aspect-square rounded-[3px]', levelClass(value))}
                  style={{ gridColumn: column, gridRow: row }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-600" aria-hidden="true">
        Less
        {['bg-slate-100', 'bg-indigo-200', 'bg-indigo-400', 'bg-indigo-700'].map((color) => (
          <span key={color} className={cn('size-3 rounded-[3px]', color)} />
        ))}
        More
      </div>

      <div className="sr-only">
        <table>
          <caption>Check-ins and completion by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Check-ins</th>
              <th scope="col">Completion</th>
            </tr>
          </thead>
          <tbody>
            {months.map((row) => (
              <tr key={row.month}>
                <th scope="row">{formatMonthLabel(row.month)}</th>
                <td>{row.done}</td>
                <td>{row.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
