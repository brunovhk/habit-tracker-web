import { CalendarCheck, Flame, Gauge, Target, type LucideIcon } from 'lucide-react';
import type { Goal } from '@/features/goals/schemas/goal.schemas';
import type { GoalStats } from '@/features/stats/schemas/stats.schemas';

export type AchievementGroupId = 'streaks' | 'check-ins' | 'consistency' | 'goals';

export interface Achievement {
  id: string;
  group: AchievementGroupId;
  title: string;
  description: string;
  /** What `value` and `target` count, e.g. "days". */
  unit: string;
  target: number;
  value: number;
  earned: boolean;
  /** 0 to 1, capped once earned. */
  progress: number;
}

export interface AchievementGroup {
  id: AchievementGroupId;
  title: string;
  icon: LucideIcon;
  achievements: Achievement[];
}

/** A goal needs this many check-ins before its completion rate counts as consistency. */
export const MIN_CHECK_INS_FOR_CONSISTENCY = 14;

interface Totals {
  bestStreak: number;
  totalCheckIns: number;
  bestRate: number;
  activeGoals: number;
}

export function totalsOf(goals: readonly Goal[], stats: ReadonlyMap<string, GoalStats>): Totals {
  let bestStreak = 0;
  let totalCheckIns = 0;
  let bestRate = 0;
  goals.forEach((goal) => {
    const goalStats = stats.get(goal.id);
    if (!goalStats) {
      return;
    }
    bestStreak = Math.max(bestStreak, goalStats.longestStreak);
    totalCheckIns += goalStats.totalCheckIns;
    if (goalStats.totalCheckIns >= MIN_CHECK_INS_FOR_CONSISTENCY) {
      bestRate = Math.max(bestRate, Math.floor(goalStats.completionRate));
    }
  });
  return {
    bestStreak,
    totalCheckIns,
    bestRate,
    activeGoals: goals.filter((goal) => !goal.isArchived).length,
  };
}

interface Milestone {
  target: number;
  title: string;
  description: string;
}

const STREAKS: Milestone[] = [
  { target: 3, title: 'Warming up', description: 'Keep a goal going for 3 days in a row.' },
  { target: 7, title: 'One week strong', description: 'Reach a 7-day streak on any goal.' },
  { target: 14, title: 'Two weeks in', description: 'Reach a 14-day streak on any goal.' },
  { target: 30, title: 'A whole month', description: 'Reach a 30-day streak on any goal.' },
  { target: 60, title: 'Two months', description: 'Reach a 60-day streak on any goal.' },
  { target: 100, title: 'Centurion', description: 'Reach a 100-day streak on any goal.' },
];

const CHECK_INS: Milestone[] = [
  { target: 1, title: 'First step', description: 'Make your first check-in.' },
  { target: 10, title: 'Ten down', description: 'Make 10 check-ins in total.' },
  { target: 50, title: 'Fifty and counting', description: 'Make 50 check-ins in total.' },
  { target: 100, title: 'The hundred club', description: 'Make 100 check-ins in total.' },
  { target: 250, title: 'Dedicated', description: 'Make 250 check-ins in total.' },
  { target: 500, title: 'Unstoppable', description: 'Make 500 check-ins in total.' },
];

const CONSISTENCY: Milestone[] = [
  {
    target: 70,
    title: 'Steady',
    description: `Complete 70% of the days of a goal with at least ${String(MIN_CHECK_INS_FOR_CONSISTENCY)} check-ins.`,
  },
  {
    target: 80,
    title: 'Reliable',
    description: `Complete 80% of the days of a goal with at least ${String(MIN_CHECK_INS_FOR_CONSISTENCY)} check-ins.`,
  },
  {
    target: 90,
    title: 'Rock solid',
    description: `Complete 90% of the days of a goal with at least ${String(MIN_CHECK_INS_FOR_CONSISTENCY)} check-ins.`,
  },
];

const GOALS: Milestone[] = [
  { target: 1, title: 'Goal setter', description: 'Have an active goal.' },
  { target: 3, title: 'Juggling habits', description: 'Have 3 active goals at once.' },
  { target: 5, title: 'Full plate', description: 'Have 5 active goals at once.' },
];

function build(
  group: AchievementGroupId,
  milestones: readonly Milestone[],
  value: number,
  unit: string,
): Achievement[] {
  return milestones.map((milestone) => ({
    id: `${group}-${String(milestone.target)}`,
    group,
    title: milestone.title,
    description: milestone.description,
    unit,
    target: milestone.target,
    value,
    earned: value >= milestone.target,
    progress: Math.min(value / milestone.target, 1),
  }));
}

/** The achievements, in groups, worked out from the stats of every goal. */
export function buildAchievementGroups(totals: Totals): AchievementGroup[] {
  return [
    {
      id: 'streaks',
      title: 'Streaks',
      icon: Flame,
      achievements: build('streaks', STREAKS, totals.bestStreak, 'days'),
    },
    {
      id: 'check-ins',
      title: 'Check-ins',
      icon: CalendarCheck,
      achievements: build('check-ins', CHECK_INS, totals.totalCheckIns, 'check-ins'),
    },
    {
      id: 'consistency',
      title: 'Consistency',
      icon: Gauge,
      achievements: build('consistency', CONSISTENCY, totals.bestRate, '%'),
    },
    {
      id: 'goals',
      title: 'Goals',
      icon: Target,
      achievements: build('goals', GOALS, totals.activeGoals, 'goals'),
    },
  ];
}
