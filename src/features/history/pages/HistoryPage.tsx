import { History as HistoryIcon, StickyNote } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useGoalsCheckIns } from '@/features/check-ins/hooks/useGoalsCheckIns';
import { trackGoal } from '@/features/check-ins/utils/tracking';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { MonthNav } from '@/shared/components/MonthNav';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { formatDayLabel, formatMonthLabel } from '@/shared/utils/calendar';
import { monthOf, todayIn } from '@/shared/utils/dates';
import { pluralize } from '@/shared/utils/format';
import { buildTimeline } from '../utils/timeline';

const ALL_GOALS = 'all';

/** Every check-in of a month as a timeline, with its notes, filtered by goal. */
export function HistoryPage() {
  usePageTitle('History');
  const { user } = useAuth();
  const userTimezone = user?.timezone ?? 'UTC';
  const currentMonth = monthOf(todayIn(userTimezone));
  const [month, setMonth] = useState(currentMonth);
  const [goalId, setGoalId] = useState(ALL_GOALS);
  const [onlyNotes, setOnlyNotes] = useState(false);
  const goalsQuery = useGoals('all');
  const goals = goalsQuery.data ?? [];
  // A goal that was removed from the list leaves the filter instead of showing nothing.
  const selectedGoal = goals.find((goal) => goal.id === goalId);
  const shown = selectedGoal ? [selectedGoal] : goals;
  const checkIns = useGoalsCheckIns(
    shown.map((goal) => goal.id),
    [month],
  );
  const timeline = buildTimeline(shown, checkIns.byGoal, { onlyNotes });
  const total = timeline.reduce((sum, day) => sum + day.entries.length, 0);
  const firstMonth = goals.reduce((first, goal) => {
    const start = monthOf(trackGoal(goal, userTimezone).start);
    return start < first ? start : first;
  }, currentMonth);

  return (
    <section aria-labelledby="history-title">
      <h1 id="history-title" className="text-2xl font-semibold tracking-tight">
        History
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Everything you checked in, day by day, with your notes.
      </p>

      {goalsQuery.isPending && (
        <LoadingRegion label="Loading your history" className="mt-6">
          <Card className="space-y-4 p-4 sm:p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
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
            icon={HistoryIcon}
            title="No history yet"
            description="Your check-ins will be listed here as soon as you make your first one."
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
        <Card className="mt-6 p-4 sm:p-6">
          <MonthNav month={month} min={firstMonth} max={currentMonth} onChange={setMonth} />

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="flex max-w-full min-w-0 items-center gap-2 text-sm font-medium text-slate-700">
              Goal
              <select
                value={selectedGoal?.id ?? ALL_GOALS}
                onChange={(event) => {
                  setGoalId(event.target.value);
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-normal text-ellipsis text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
              >
                <option value={ALL_GOALS}>All goals</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                    {goal.isArchived ? ' (archived)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={onlyNotes}
                onChange={(event) => {
                  setOnlyNotes(event.target.checked);
                }}
                className="size-4 rounded border-slate-300 accent-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
              />
              Only with notes
            </label>
            <p className="ml-auto text-sm text-slate-600" role="status">
              {checkIns.isPending
                ? 'Loading check-ins…'
                : `${pluralize(total, 'check-in')} in ${formatMonthLabel(month)}`}
            </p>
          </div>

          {checkIns.isError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              Some check-ins could not be loaded.{' '}
              <button type="button" className="font-medium underline" onClick={checkIns.refetch}>
                Try again
              </button>
            </div>
          )}

          {!checkIns.isPending && timeline.length === 0 && (
            <p className="mt-8 text-center text-sm text-slate-600">
              {onlyNotes ? 'No check-in with a note in this month.' : 'No check-ins in this month.'}
            </p>
          )}

          <ol className="mt-4 space-y-6">
            {timeline.map(({ day, entries }) => (
              <li key={day}>
                <h3 className="text-sm font-semibold text-slate-900">{formatDayLabel(day)}</h3>
                <ul className="mt-2 divide-y divide-slate-200/80 rounded-xl border border-slate-200/80">
                  {entries.map((entry) => (
                    <li key={entry.id} className="px-4 py-3">
                      <Link
                        to={`/goals/${entry.goalId}`}
                        className="font-medium text-slate-900 hover:text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"
                      >
                        {entry.title}
                      </Link>
                      {entry.isArchived && (
                        <span className="ml-2 text-xs text-slate-500">archived</span>
                      )}
                      {entry.note && (
                        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
                          <StickyNote
                            className="mt-0.5 size-4 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span className="break-words">{entry.note}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </section>
  );
}
