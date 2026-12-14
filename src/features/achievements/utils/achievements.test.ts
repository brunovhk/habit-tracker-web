import { emptyStats, makeGoal } from '@/test/api';
import { buildAchievementGroups, totalsOf } from './achievements';

const read = makeGoal({ id: 'g1' });
const run = makeGoal({ id: 'g2' });
const old = makeGoal({ id: 'g3', isArchived: true });

describe('totalsOf', () => {
  it('takes the best streak, the sum of check-ins and the best rate of a goal with enough check-ins', () => {
    const stats = new Map([
      ['g1', { currentStreak: 3, longestStreak: 21, completionRate: 88.9, totalCheckIns: 40 }],
      ['g2', { currentStreak: 1, longestStreak: 4, completionRate: 100, totalCheckIns: 4 }],
      ['g3', { ...emptyStats, longestStreak: 9, totalCheckIns: 12 }],
    ]);

    expect(totalsOf([read, run, old], stats)).toEqual({
      bestStreak: 21,
      totalCheckIns: 56,
      // The 100% of the goal with only 4 check-ins does not count.
      bestRate: 88,
      activeGoals: 2,
    });
  });

  it('ignores goals whose stats have not loaded', () => {
    expect(totalsOf([read], new Map())).toEqual({
      bestStreak: 0,
      totalCheckIns: 0,
      bestRate: 0,
      activeGoals: 1,
    });
  });
});

describe('buildAchievementGroups', () => {
  const groups = buildAchievementGroups({
    bestStreak: 12,
    totalCheckIns: 100,
    bestRate: 85,
    activeGoals: 2,
  });
  const find = (id: string) =>
    groups.flatMap((group) => group.achievements).find((item) => item.id === id);

  it('has four groups with unique ids', () => {
    expect(groups.map((group) => group.id)).toEqual([
      'streaks',
      'check-ins',
      'consistency',
      'goals',
    ]);
    const ids = groups.flatMap((group) => group.achievements.map((item) => item.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('marks what was reached, with the target met exactly', () => {
    expect(find('streaks-7')).toMatchObject({ earned: true, progress: 1 });
    expect(find('check-ins-100')).toMatchObject({ earned: true, progress: 1 });
    expect(find('consistency-80')).toMatchObject({ earned: true });
    expect(find('goals-1')).toMatchObject({ earned: true });
  });

  it('shows how far the rest is', () => {
    expect(find('streaks-14')).toMatchObject({ earned: false, value: 12, target: 14 });
    expect(find('streaks-14')?.progress).toBeCloseTo(12 / 14);
    expect(find('goals-3')).toMatchObject({ earned: false, progress: 2 / 3 });
    expect(find('consistency-90')).toMatchObject({ earned: false, unit: '%' });
  });
});
