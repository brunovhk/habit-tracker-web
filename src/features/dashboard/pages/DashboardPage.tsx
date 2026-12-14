import { CalendarCheck, Flame, Percent, Target } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useCheckedToday } from '@/features/check-ins/hooks/useCheckedToday';
import { CheckInToggle } from '@/features/check-ins/components/CheckInToggle';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { StatStrip, StatTile } from '@/features/stats/components/StatTile';
import { useGoalsStats } from '@/features/stats/hooks/useGoalsStats';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { daysInARow, pluralize } from '@/shared/utils/format';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { effectiveTimezone, monthOf, todayIn } from '@/shared/utils/dates';
import { ChartSkeleton, DashboardSkeleton } from '../components/DashboardSkeleton';
import { summarize } from '../utils/summary';

// Recharts is the heaviest dependency: the KPIs and the checklist paint before it arrives.
const StreakChart = lazy(() =>
  import('@/features/stats/components/StreakChart').then((m) => ({ default: m.StreakChart })),
);
const CompletionChart = lazy(() =>
  import('@/features/stats/components/CompletionChart').then((m) => ({
    default: m.CompletionChart,
  })),
);

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

/** One encouraging line about today. A day without a check-in is never framed as a failure. */
function todayMessage(checked: number, total: number): string {
  if (total > 0 && checked === total) {
    return 'Every goal is checked in. Nice work.';
  }
  const left = total - checked;
  return checked === 0
    ? `${pluralize(left, 'goal')} to check in today.`
    : `${String(checked)} done, ${String(left)} to go.`;
}

export function DashboardPage() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const userTimezone = user?.timezone ?? 'UTC';
  const goalsQuery = useGoals('active');
  const goals = goalsQuery.data ?? [];
  const stats = useGoalsStats(goals.map((goal) => goal.id));
  const today = useCheckedToday(goals, userTimezone);
  const summary = summarize(goals, stats.byGoal, today.checked);

  return (
    <section aria-labelledby="dashboard-title">
      <h1 id="dashboard-title" className="text-2xl font-semibold tracking-tight">
        Dashboard
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {goals.length > 0 && !goalsQuery.isPending
          ? `${greeting(new Date())}${user?.name ? `, ${user.name.split(' ')[0] ?? user.name}` : ''}. ${todayMessage(summary.checkedToday, summary.activeGoals)}`
          : 'Your daily check-ins, streaks and completion at a glance.'}
      </p>

      {goalsQuery.isPending && <DashboardSkeleton />}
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
            icon={CalendarCheck}
            title="Nothing to track yet"
            description="Create a goal and check in every day to see your streaks and progress here."
            action={
              <Link to="/goals">
                <Button>
                  <Target className="size-4" aria-hidden="true" />
                  Create your first goal
                </Button>
              </Link>
            }
          />
        </div>
      )}

      {goals.length > 0 && (
        <div className="mt-6 space-y-6">
          <Card className="p-4 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-semibold">Today's check-ins</h2>
              <p className="tabular text-sm text-slate-500">
                {summary.checkedToday} of {summary.activeGoals} done
              </p>
            </div>
            <div
              aria-hidden="true"
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{ width: `${String((summary.checkedToday / summary.activeGoals) * 100)}%` }}
              />
            </div>
            <ul className="mt-2 divide-y divide-slate-100">
              {goals.map((goal) => {
                const day = todayIn(effectiveTimezone(goal.timezone, userTimezone));
                const streak = stats.byGoal.get(goal.id)?.currentStreak;
                return (
                  <li
                    key={goal.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/goals/${goal.id}`}
                        className="block truncate font-medium hover:text-indigo-700 hover:underline"
                      >
                        {goal.title}
                      </Link>
                      {streak !== undefined && streak > 0 && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <Flame className="size-3.5 text-amber-500" aria-hidden="true" />
                          {String(streak)}-day streak
                        </p>
                      )}
                    </div>
                    <CheckInToggle goalId={goal.id} day={day} month={monthOf(day)} />
                  </li>
                );
              })}
            </ul>
          </Card>

          <StatStrip>
            <StatTile label="Active goals" value={String(summary.activeGoals)} icon={Target} />
            <StatTile
              label="Checked in today"
              value={`${String(summary.checkedToday)}/${String(summary.activeGoals)}`}
              hint={
                summary.checkedToday === summary.activeGoals
                  ? 'All done for today'
                  : 'goals left today'
              }
              icon={CalendarCheck}
            />
            <StatTile
              label="Best current streak"
              value={summary.bestStreak === null ? '–' : String(summary.bestStreak)}
              hint={daysInARow(summary.bestStreak)}
              icon={Flame}
              tone="warm"
            />
            <StatTile
              label="Average completion"
              value={
                summary.averageCompletion === null ? '–' : `${String(summary.averageCompletion)}%`
              }
              hint="across active goals"
              icon={Percent}
            />
          </StatStrip>

          {stats.isError && (
            <p role="alert" className="text-sm text-red-700">
              Some stats could not be loaded. Reload the page to try again.
            </p>
          )}
          {summary.rows.length > 0 && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="Streaks">
                <Suspense fallback={<ChartSkeleton />}>
                  <StreakChart
                    data={summary.rows.map(({ id, title, currentStreak, longestStreak }) => ({
                      id,
                      goal: title,
                      current: currentStreak,
                      longest: longestStreak,
                    }))}
                  />
                </Suspense>
              </Panel>
              <Panel title="Completion rate">
                <Suspense fallback={<ChartSkeleton />}>
                  <CompletionChart
                    data={summary.rows.map(({ id, title, completionRate }) => ({
                      id,
                      goal: title,
                      rate: completionRate,
                    }))}
                  />
                </Suspense>
              </Panel>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
