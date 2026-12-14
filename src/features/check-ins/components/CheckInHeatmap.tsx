import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { normalizeError } from '@/core/http/api-error';
import {
  formatDayLabel,
  formatMonthLabel,
  monthGrid,
  shiftDay,
  shiftMonth,
} from '@/shared/utils/calendar';
import { cn } from '@/shared/utils/cn';
import { monthOf, todayIn } from '@/shared/utils/dates';
import { pluralize } from '@/shared/utils/format';
import { useCheckIns } from '../hooks/useCheckIns';
import type { CheckIn } from '../schemas/check-in.schemas';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

interface CheckInHeatmapProps {
  goalId: string;
  /** The goal's effective IANA timezone: it decides which day is "today". */
  timezone: string;
  /** When the goal was created; months before it are not offered. */
  createdAt: string;
}

type DayState = 'checked' | 'missed' | 'upcoming' | 'loading';

function describe(day: string, state: DayState, checkIn: CheckIn | undefined): string {
  const label = formatDayLabel(day);
  if (state === 'checked') {
    return checkIn?.note ? `${label}: checked in. Note: ${checkIn.note}` : `${label}: checked in`;
  }
  if (state === 'loading') {
    return `${label}: loading`;
  }
  return state === 'upcoming' ? `${label}: upcoming` : `${label}: no check-in`;
}

/** A month calendar of one goal's check-ins, with month navigation and keyboard support. */
export function CheckInHeatmap({ goalId, timezone, createdAt }: CheckInHeatmapProps) {
  const today = todayIn(timezone);
  const currentMonth = monthOf(today);
  const firstMonth = monthOf(todayIn(timezone, new Date(createdAt)));
  const [month, setMonth] = useState(currentMonth);
  const [focusedDay, setFocusedDay] = useState<string | null>(null);
  const cellRefs = useRef(new Map<string, HTMLDivElement>());
  const pendingFocus = useRef<string | null>(null);
  const checkIns = useCheckIns(goalId, month);
  const { days, leadingBlanks } = monthGrid(month);
  const checkInsByDay = new Map(checkIns.data?.map((checkIn) => [checkIn.date, checkIn]));
  const checkedCount = checkInsByDay.size;
  // The one cell in the tab order: the focused day, else today, else the first of the month.
  const tabStop =
    focusedDay && days.includes(focusedDay)
      ? focusedDay
      : days.includes(today)
        ? today
        : (days[0] ?? null);

  useEffect(() => {
    if (pendingFocus.current) {
      cellRefs.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  });

  const goToMonth = (next: string) => {
    setMonth(next);
    setFocusedDay(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, day: string) => {
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let target: string | undefined;
    const delta = moves[event.key];
    if (delta !== undefined) {
      target = shiftDay(day, delta);
    } else if (event.key === 'Home') {
      target = days[0];
    } else if (event.key === 'End') {
      target = days.at(-1);
    }
    if (target === undefined || !days.includes(target)) {
      return;
    }
    event.preventDefault();
    pendingFocus.current = target;
    setFocusedDay(target);
  };

  const cells: (string | null)[] = [...Array<null>(leadingBlanks).fill(null), ...days];
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold" aria-live="polite">
          {formatMonthLabel(month)}
        </h2>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={month <= firstMonth}
            onClick={() => {
              goToMonth(shiftMonth(month, -1));
            }}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= currentMonth}
            onClick={() => {
              goToMonth(shiftMonth(month, 1));
            }}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {checkIns.isError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {normalizeError(checkIns.error).message}{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              void checkIns.refetch();
            }}
          >
            Try again
          </button>
        </div>
      )}

      <div
        role="grid"
        aria-label={`Check-ins in ${formatMonthLabel(month)}`}
        aria-busy={checkIns.isPending}
        className="mt-3 grid gap-1"
      >
        <div role="row" className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((weekday) => (
            <div
              key={weekday}
              role="columnheader"
              className="text-center text-xs font-medium text-slate-500"
            >
              {weekday}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div
            key={week.find((day) => day !== null) ?? 'empty'}
            role="row"
            className="grid grid-cols-7 gap-1"
          >
            {week.map((day, index) => {
              if (day === null) {
                return <div key={`blank-${String(index)}`} role="gridcell" aria-hidden="true" />;
              }
              const checkIn = checkInsByDay.get(day);
              // Until the month loads, a past day is unknown: do not claim it was missed.
              const state: DayState = checkIn
                ? 'checked'
                : day > today
                  ? 'upcoming'
                  : checkIns.isPending
                    ? 'loading'
                    : 'missed';
              const label = describe(day, state, checkIn);
              return (
                <div
                  key={day}
                  role="gridcell"
                  tabIndex={day === tabStop ? 0 : -1}
                  aria-label={label}
                  data-state={state}
                  ref={(element) => {
                    if (element) {
                      cellRefs.current.set(day, element);
                    } else {
                      cellRefs.current.delete(day);
                    }
                  }}
                  onFocus={() => {
                    setFocusedDay(day);
                  }}
                  onKeyDown={(event) => {
                    handleKeyDown(event, day);
                  }}
                  className={cn(
                    'group tabular relative flex aspect-square items-center justify-center rounded-lg text-sm font-medium outline-offset-2 transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-indigo-600 motion-reduce:transition-none motion-reduce:hover:scale-100',
                    state === 'checked' &&
                      'bg-indigo-600 text-white shadow-sm shadow-indigo-900/25',
                    state === 'missed' && 'bg-slate-100 text-slate-600',
                    state === 'loading' &&
                      'animate-pulse bg-slate-100 text-slate-500 motion-reduce:animate-none',
                    state === 'upcoming' && 'border border-dashed border-slate-300 text-slate-500',
                    day === today && 'ring-2 ring-indigo-600 ring-offset-2',
                  )}
                >
                  {Number(day.slice(8))}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max max-w-48 -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1 text-xs font-normal text-white shadow-lg group-hover:block group-focus:block"
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-indigo-600" aria-hidden="true" />
          Checked in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm bg-slate-100 ring-1 ring-slate-200"
            aria-hidden="true"
          />
          No check-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm border border-dashed border-slate-300"
            aria-hidden="true"
          />
          Upcoming
        </span>
        <span className="ml-auto" role="status">
          {checkIns.isPending
            ? 'Loading check-ins…'
            : `${pluralize(checkedCount, 'check-in')} this month`}
        </span>
      </div>
    </div>
  );
}
