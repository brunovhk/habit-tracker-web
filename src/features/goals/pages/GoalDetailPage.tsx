import { ArrowLeft, CalendarCheck, Flame, Globe, Percent, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { CheckInHeatmap } from '@/features/check-ins/components/CheckInHeatmap';
import { CheckInToggle } from '@/features/check-ins/components/CheckInToggle';
import { StatStrip, StatTile } from '@/features/stats/components/StatTile';
import { useGoalStats } from '@/features/stats/hooks/useGoalStats';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { daysInARow } from '@/shared/utils/format';
import { effectiveTimezone, monthOf, todayIn } from '@/shared/utils/dates';
import { GoalDetailSkeleton } from '../components/GoalDetailSkeleton';
import { useGoal } from '../hooks/useGoals';

function BackLink() {
  return (
    <Link
      to="/goals"
      className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All goals
    </Link>
  );
}

export function GoalDetailPage() {
  const { goalId = '' } = useParams();
  const { user } = useAuth();
  const goal = useGoal(goalId);
  const stats = useGoalStats(goalId);
  usePageTitle(goal.data?.title ?? (goal.isError ? 'Goal not found' : 'Goal'));

  if (goal.isPending) {
    return <GoalDetailSkeleton />;
  }
  if (goal.isError) {
    const error = normalizeError(goal.error);
    return (
      <section aria-labelledby="goal-error-title">
        <BackLink />
        <h1 id="goal-error-title" className="mt-4 text-2xl font-semibold tracking-tight">
          {error.status === 404 || error.status === 400
            ? 'Goal not found'
            : 'Could not load the goal'}
        </h1>
        <p role="alert" className="mt-2 text-sm text-slate-600">
          {error.message}
        </p>
        {error.status !== 404 && error.status !== 400 && (
          <Button
            className="mt-4"
            onClick={() => {
              void goal.refetch();
            }}
          >
            Try again
          </Button>
        )}
      </section>
    );
  }

  const timezone = effectiveTimezone(goal.data.timezone, user?.timezone ?? 'UTC');
  const today = todayIn(timezone);
  const numbers = stats.data;
  const show = (value: number | undefined, suffix = '') =>
    value === undefined ? '–' : `${String(value)}${suffix}`;

  return (
    <section aria-labelledby="goal-title">
      <BackLink />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 id="goal-title" className="text-2xl font-semibold tracking-tight">
            {goal.data.title}
          </h1>
          {goal.data.description && (
            <p className="mt-1 text-sm text-slate-600">{goal.data.description}</p>
          )}
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
            <Globe className="size-4" aria-hidden="true" />
            {timezone}
            {goal.data.isArchived && (
              <span className="ml-2 font-medium text-slate-600">Archived</span>
            )}
          </p>
        </div>
        <CheckInToggle
          goalId={goal.data.id}
          day={today}
          month={monthOf(today)}
          disabled={goal.data.isArchived}
        />
      </div>

      <StatStrip className="mt-6">
        <StatTile
          label="Current streak"
          value={show(numbers?.currentStreak)}
          hint={daysInARow(numbers?.currentStreak ?? null)}
          icon={Flame}
          tone="warm"
        />
        <StatTile
          label="Longest streak"
          value={show(numbers?.longestStreak)}
          hint={daysInARow(numbers?.longestStreak ?? null)}
          icon={Trophy}
          tone="warm"
        />
        <StatTile
          label="Completion rate"
          value={show(numbers?.completionRate, '%')}
          hint="of tracked days"
          icon={Percent}
        />
        <StatTile
          label="Total check-ins"
          value={show(numbers?.totalCheckIns)}
          icon={CalendarCheck}
        />
      </StatStrip>
      {stats.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {normalizeError(stats.error).message}
        </p>
      )}

      <Card className="mt-6 p-4 sm:p-6">
        <CheckInHeatmap goalId={goal.data.id} timezone={timezone} createdAt={goal.data.createdAt} />
      </Card>
    </section>
  );
}
