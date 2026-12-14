import { CalendarCheck, Flame, Percent, Target } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useCheckedToday } from '@/features/check-ins/hooks/useCheckedToday';
import { CheckInToggle } from '@/features/check-ins/components/CheckInToggle';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { StatTile } from '@/features/stats/components/StatTile';
import { useGoalsStats } from '@/features/stats/hooks/useGoalsStats';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { daysInARow } from '@/shared/utils/format';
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

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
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
        Your daily check-ins, streaks and completion at a glance.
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
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
            />
            <StatTile
              label="Average completion"
              value={
                summary.averageCompletion === null ? '–' : `${String(summary.averageCompletion)}%`
              }
              hint="across active goals"
              icon={Percent}
            />
          </div>

          <Card title="Today's check-ins">
            <ul className="divide-y divide-slate-100">
              {goals.map((goal) => {
                const day = todayIn(effectiveTimezone(goal.timezone, userTimezone));
                return (
                  <li
                    key={goal.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Link
                      to={`/goals/${goal.id}`}
                      className="min-w-0 truncate font-medium hover:underline"
                    >
                      {goal.title}
                    </Link>
                    <CheckInToggle goalId={goal.id} day={day} month={monthOf(day)} />
                  </li>
                );
              })}
            </ul>
          </Card>

          {stats.isError && (
            <p role="alert" className="text-sm text-red-700">
              Some stats could not be loaded. Reload the page to try again.
            </p>
          )}
          {summary.rows.length > 0 && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Streaks">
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
              </Card>
              <Card title="Completion rate">
                <Suspense fallback={<ChartSkeleton />}>
                  <CompletionChart
                    data={summary.rows.map(({ id, title, completionRate }) => ({
                      id,
                      goal: title,
                      rate: completionRate,
                    }))}
                  />
                </Suspense>
              </Card>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
