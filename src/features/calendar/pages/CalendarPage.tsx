import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useGoalsCheckIns } from '@/features/check-ins/hooks/useGoalsCheckIns';
import { checkedByDay, trackGoal } from '@/features/check-ins/utils/tracking';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { MonthNav } from '@/shared/components/MonthNav';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { useRovingDays } from '@/shared/hooks/useRovingDays';
import { monthGrid } from '@/shared/utils/calendar';
import { monthOf, todayIn } from '@/shared/utils/dates';
import { DayCell } from '../components/DayCell';
import { DayPanel } from '../components/DayPanel';
import { dayProgress } from '../utils/day-progress';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Every active goal on one month calendar, with the day's check-ins one click away. */
export function CalendarPage() {
  usePageTitle('Calendar');
  const { user } = useAuth();
  const userTimezone = user?.timezone ?? 'UTC';
  const today = todayIn(userTimezone);
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(null);
  const goalsQuery = useGoals('active');
  const goals = goalsQuery.data ?? [];
  const checkIns = useGoalsCheckIns(
    goals.map((goal) => goal.id),
    [month],
  );
  const tracked = goals.map((goal) => trackGoal(goal, userTimezone, checkIns.byGoal.get(goal.id)));
  const checked = checkedByDay(checkIns.byGoal);
  const { days, leadingBlanks } = monthGrid(month);
  const activeDay =
    selected && days.includes(selected)
      ? selected
      : days.includes(today)
        ? today
        : (days[0] ?? today);
  const roving = useRovingDays(days, activeDay);
  const firstMonth = tracked.reduce(
    (first, item) => (monthOf(item.start) < first ? monthOf(item.start) : first),
    currentMonth,
  );

  const cells: (string | null)[] = [...Array<null>(leadingBlanks).fill(null), ...days];
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  const dayCheckIns = new Map(
    (checkIns.byGoal.size > 0 ? [...checkIns.byGoal] : []).map(([goalId, list]) => [
      goalId,
      list.find((checkIn) => checkIn.date === activeDay),
    ]),
  );

  return (
    <section aria-labelledby="calendar-title">
      <h1 id="calendar-title" className="text-2xl font-semibold tracking-tight">
        Calendar
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Every goal on one calendar. Pick a day to see it, check in or undo.
      </p>

      {goalsQuery.isPending && (
        <LoadingRegion label="Loading your calendar" className="mt-6">
          <Card className="p-4 sm:p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-4 h-72 w-full" />
          </Card>
        </LoadingRegion>
      )}

      {goalsQuery.isError && (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {normalizeError(goalsQuery.error).message}{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              void goalsQuery.refetch();
            }}
          >
            Try again
          </button>
        </div>
      )}

      {goalsQuery.data?.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={CalendarDays}
            title="Nothing to show yet"
            description="Create a goal and your check-ins will fill this calendar."
            action={
              <Link
                to="/goals"
                className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-900/20 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Create your first goal
              </Link>
            }
          />
        </div>
      )}

      {goals.length > 0 && (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <Card className="p-4 sm:p-6">
            <MonthNav
              month={month}
              min={firstMonth}
              max={currentMonth}
              onChange={(next) => {
                setMonth(next);
                setSelected(null);
                roving.reset();
              }}
            />

            {checkIns.isError && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                Some check-ins could not be loaded.{' '}
                <Button variant="ghost" className="px-1 py-0 underline" onClick={checkIns.refetch}>
                  Try again
                </Button>
              </div>
            )}

            <div
              role="grid"
              aria-label="Check-ins of all goals"
              aria-busy={checkIns.isPending}
              className="mt-3 grid gap-1 sm:gap-1.5"
            >
              <div role="row" className="grid grid-cols-7 gap-1 sm:gap-1.5">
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
                  className="grid grid-cols-7 gap-1 sm:gap-1.5"
                >
                  {week.map((day, index) =>
                    day === null ? (
                      <div key={`blank-${String(index)}`} role="gridcell" aria-hidden="true" />
                    ) : (
                      <div key={day} role="gridcell">
                        <DayCell
                          day={day}
                          progress={dayProgress(tracked, checked, day)}
                          isToday={day === today}
                          isSelected={day === activeDay}
                          isFuture={day > today}
                          isLoading={checkIns.isPending && day <= today}
                          onClick={() => {
                            setSelected(day);
                          }}
                          {...roving.dayProps(day)}
                        />
                      </div>
                    ),
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-indigo-600" aria-hidden="true" />
                All goals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-3 rounded-sm bg-indigo-100 ring-1 ring-indigo-200"
                  aria-hidden="true"
                />
                Some goals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-3 rounded-sm bg-slate-100 ring-1 ring-slate-200"
                  aria-hidden="true"
                />
                None
              </span>
            </div>
          </Card>

          <DayPanel day={activeDay} tracked={tracked} checkInsByGoal={dayCheckIns} />
        </div>
      )}
    </section>
  );
}
