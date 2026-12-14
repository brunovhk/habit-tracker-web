import type { Goal } from '@/features/goals/schemas/goal.schemas';
import type { GoalStats } from '@/features/stats/schemas/stats.schemas';

export interface GoalStatsRow extends GoalStats {
  id: string;
  title: string;
}

export interface DashboardSummary {
  activeGoals: number;
  checkedToday: number;
  /** `null` until at least one goal's stats have loaded. */
  bestStreak: number | null;
  /** Mean completion rate (0-100, one decimal), `null` until stats have loaded. */
  averageCompletion: number | null;
  /** Goals whose stats have loaded, in the order of `goals`. */
  rows: GoalStatsRow[];
}

export function summarize(
  goals: readonly Goal[],
  statsByGoal: ReadonlyMap<string, GoalStats>,
  checkedToday: ReadonlySet<string>,
): DashboardSummary {
  const rows = goals.flatMap((goal) => {
    const stats = statsByGoal.get(goal.id);
    return stats ? [{ id: goal.id, title: goal.title, ...stats }] : [];
  });
  const total = rows.reduce((sum, row) => sum + row.completionRate, 0);

  return {
    activeGoals: goals.length,
    checkedToday: goals.filter((goal) => checkedToday.has(goal.id)).length,
    bestStreak: rows.length > 0 ? Math.max(...rows.map((row) => row.currentStreak)) : null,
    averageCompletion: rows.length > 0 ? Math.round((total / rows.length) * 10) / 10 : null,
    rows,
  };
}
