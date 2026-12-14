import { Check, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useGoalsStats } from '@/features/stats/hooks/useGoalsStats';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingRegion, Skeleton } from '@/shared/components/Skeleton';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { cn } from '@/shared/utils/cn';
import { buildAchievementGroups, totalsOf, type Achievement } from '../utils/achievements';

function AchievementRow({
  achievement,
  icon: Icon,
}: {
  achievement: Achievement;
  icon: typeof Trophy;
}) {
  const { earned, title, description, value, target, unit, progress } = achievement;

  return (
    <li className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
      <span
        aria-hidden="true"
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-xl',
          earned ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400',
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-slate-600">{description}</p>
      </div>
      <div className="w-28 shrink-0 text-right sm:w-36">
        {earned ? (
          <p className="inline-flex items-center gap-1 text-sm font-medium text-amber-700">
            <Check className="size-4" aria-hidden="true" />
            Unlocked
          </p>
        ) : (
          <>
            <p className="tabular text-xs text-slate-600">
              {value} of {target} {unit}
            </p>
            <div
              role="progressbar"
              aria-label={`Progress towards ${title}`}
              aria-valuemin={0}
              aria-valuemax={target}
              aria-valuenow={value}
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${String(Math.round(progress * 100))}%` }}
              />
            </div>
          </>
        )}
      </div>
    </li>
  );
}

/** Milestones worked out from the stats of every goal, with how far each one is. */
export function AchievementsPage() {
  usePageTitle('Achievements');
  const goalsQuery = useGoals('all');
  const goals = goalsQuery.data ?? [];
  const stats = useGoalsStats(goals.map((goal) => goal.id));
  const groups = buildAchievementGroups(totalsOf(goals, stats.byGoal));
  const all = groups.flatMap((group) => group.achievements);
  const unlocked = all.filter((achievement) => achievement.earned).length;
  const ready = goals.length > 0 && !stats.isPending;

  return (
    <section aria-labelledby="achievements-title">
      <h1 id="achievements-title" className="text-2xl font-semibold tracking-tight">
        Achievements
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {ready
          ? `${String(unlocked)} of ${String(all.length)} unlocked. Keep checking in to earn the rest.`
          : 'Milestones for your streaks, check-ins and consistency.'}
      </p>

      {(goalsQuery.isPending || (goals.length > 0 && stats.isPending)) && (
        <LoadingRegion label="Loading your achievements" className="mt-6 space-y-6">
          {[0, 1].map((key) => (
            <Card key={key} className="space-y-4 p-4 sm:p-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </Card>
          ))}
        </LoadingRegion>
      )}

      {(goalsQuery.isError || stats.isError) && (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {goalsQuery.isError
            ? normalizeError(goalsQuery.error).message
            : 'Some of your stats could not be loaded.'}{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => {
              if (goalsQuery.isError) {
                void goalsQuery.refetch();
              } else {
                stats.refetch();
              }
            }}
          >
            Try again
          </button>
        </div>
      )}

      {goalsQuery.data?.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={Trophy}
            title="No achievements yet"
            description="Create a goal and check in: every streak and milestone you reach shows up here."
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

      {ready && (
        <div className="mt-6 space-y-6">
          {groups.map((group) => (
            <Card key={group.id} className="p-4 sm:p-6" aria-labelledby={`group-${group.id}`}>
              <h2 id={`group-${group.id}`} className="text-base font-semibold">
                {group.title}
              </h2>
              <ul className="mt-4 divide-y divide-slate-200/80">
                {group.achievements.map((achievement) => (
                  <AchievementRow
                    key={achievement.id}
                    achievement={achievement}
                    icon={group.icon}
                  />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
