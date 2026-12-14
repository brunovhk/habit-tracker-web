import { Activity, CalendarCheck, ChartColumn, Star, TrendingUp } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useGoalsCheckIns } from '@/features/check-ins/hooks/useGoalsCheckIns';
import { checkedByDay, trackGoal } from '@/features/check-ins/utils/tracking';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { StatStrip, StatTile } from '@/features/stats/components/StatTile';
import { StatTileSkeleton } from '@/features/stats/components/StatTileSkeleton';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { formatShortMonth, monthsEndingAt } from '@/shared/utils/calendar';
import { cn } from '@/shared/utils/cn';
import { monthOf, todayIn } from '@/shared/utils/dates';
import { pluralize } from '@/shared/utils/format';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import {
  activityByDay,
  bestWeekday,
  goalRates,
  monthRates,
  periodDays,
  summarizeActivity,
  weekdayRates,
} from '../utils/insights';

// Recharts is the heaviest dependency: the numbers and the heatmap paint before it arrives.
const RateColumnChart = lazy(() =>
  import('../components/RateColumnChart').then((m) => ({ default: m.RateColumnChart })),
);
const CompletionChart = lazy(() =>
  import('@/features/stats/components/CompletionChart').then((m) => ({
    default: m.CompletionChart,
  })),
);

const PERIODS = [1, 3, 6] as const;
const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function ChartFallback() {
  return <Skeleton className="h-56 w-full" />;
}

/** How the goals did together over the last months: heatmap, best days, trend and ranking. */
export function InsightsPage() {
  usePageTitle('Insights');
  const { user } = useAuth();
  const userTimezone = user?.timezone ?? 'UTC';
  const today = todayIn(userTimezone);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(3);
  const goalsQuery = useGoals('active');
  const goals = goalsQuery.data ?? [];
  const months = monthsEndingAt(monthOf(today), period);
  const checkIns = useGoalsCheckIns(
    goals.map((goal) => goal.id),
    months,
  );
  const tracked = goals.map((goal) => trackGoal(goal, userTimezone, checkIns.byGoal.get(goal.id)));
  const checked = checkedByDay(checkIns.byGoal);
  const days = periodDays(months, today);
  const activity = activityByDay(tracked, checked, days);
  const summary = summarizeActivity(activity);
  const weekdays = weekdayRates(activity);
  const best = bestWeekday(weekdays);
  const monthly = monthRates(activity, months);
  const bestMonth = monthly.reduce<(typeof monthly)[number] | null>(
    (top, row) => (row.possible > 0 && (top === null || row.rate > top.rate) ? row : top),
    null,
  );
  const perGoal = goalRates(tracked, checked, days);
  const loading = goalsQuery.isPending || (goals.length > 0 && checkIns.isPending);
  const periodLabel = period === 1 ? 'this month' : `in the last ${String(period)} months`;

  return (
    <section aria-labelledby="insights-title">
      <h1 id="insights-title" className="text-2xl font-semibold tracking-tight">
        Insights
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        How all your goals did together: your best days, the trend and the ranking.
      </p>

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
            icon={ChartColumn}
            title="Nothing to analyse yet"
            description="Insights appear once you have a goal and a few check-ins."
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

      {(goals.length > 0 || goalsQuery.isPending) && (
        <>
          <div
            role="group"
            aria-label="Period"
            className="mt-6 inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-card"
          >
            {PERIODS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => {
                  setPeriod(value);
                }}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
                  period === value
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                {value === 1 ? 'This month' : `${String(value)} months`}
              </button>
            ))}
          </div>

          {checkIns.isError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              Some check-ins could not be loaded, so the numbers below may be low.{' '}
              <button type="button" className="font-medium underline" onClick={checkIns.refetch}>
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <LoadingRegion label="Loading your insights" className="mt-6 space-y-6">
              <StatStrip>
                {[0, 1, 2, 3].map((key) => (
                  <StatTileSkeleton key={key} />
                ))}
              </StatStrip>
              <Card className="p-4 sm:p-6">
                <Skeleton className="h-36 w-full" />
              </Card>
            </LoadingRegion>
          ) : (
            <div className="mt-6 space-y-6">
              <StatStrip>
                <StatTile
                  label="Check-ins"
                  value={String(summary.checkIns)}
                  hint={periodLabel}
                  icon={CalendarCheck}
                />
                <StatTile
                  label="Active days"
                  value={String(summary.activeDays)}
                  hint={`of ${pluralize(summary.trackedDays, 'day')}`}
                  icon={Activity}
                />
                <StatTile
                  label="Perfect days"
                  value={String(summary.perfectDays)}
                  hint="every goal checked in"
                  icon={Star}
                  tone="warm"
                />
                <StatTile
                  label="Best weekday"
                  value={best ? (WEEKDAY_NAMES[best.weekday] ?? '–') : '–'}
                  hint={best ? `${String(best.rate)}% of goal-days` : 'no data yet'}
                  icon={TrendingUp}
                />
              </StatStrip>

              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Activity">
                  <ActivityHeatmap
                    days={days}
                    activity={activity}
                    months={monthly}
                    checkIns={summary.checkIns}
                  />
                </Panel>

                <Panel title="Completion by weekday">
                  <Suspense fallback={<ChartFallback />}>
                    <RateColumnChart
                      title="Completion rate by weekday"
                      rowLabel="Weekday"
                      bestId={best ? String(best.weekday) : undefined}
                      data={weekdays.map((row) => ({
                        id: String(row.weekday),
                        label: (WEEKDAY_NAMES[row.weekday] ?? '').slice(0, 3),
                        rate: row.rate,
                        possible: row.possible,
                      }))}
                    />
                  </Suspense>
                </Panel>
                <Panel title="Completion by month">
                  <Suspense fallback={<ChartFallback />}>
                    <RateColumnChart
                      title="Completion rate by month"
                      rowLabel="Month"
                      bestId={bestMonth?.month}
                      data={monthly.map((row) => ({
                        id: row.month,
                        label: formatShortMonth(row.month),
                        rate: row.rate,
                        possible: row.possible,
                      }))}
                    />
                  </Suspense>
                </Panel>
                {perGoal.length > 0 && (
                  <Panel title="Completion by goal">
                    <Suspense fallback={<ChartFallback />}>
                      <CompletionChart
                        data={perGoal.map((row) => ({
                          id: row.id,
                          goal: row.title,
                          rate: row.rate,
                        }))}
                      />
                    </Suspense>
                  </Panel>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
