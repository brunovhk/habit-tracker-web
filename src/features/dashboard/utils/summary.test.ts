import { emptyStats, makeGoal } from '@/test/api';
import { summarize } from './summary';

const a = makeGoal({ id: 'a', title: 'Read' });
const b = makeGoal({ id: 'b', title: 'Run' });

describe('summarize', () => {
  it('has no numbers to show before any stats load', () => {
    expect(summarize([a, b], new Map(), new Set())).toEqual({
      activeGoals: 2,
      checkedToday: 0,
      bestStreak: null,
      averageCompletion: null,
      rows: [],
    });
  });

  it('counts today, picks the best streak and averages the completion rate', () => {
    const stats = new Map([
      ['a', { ...emptyStats, currentStreak: 4, longestStreak: 9, completionRate: 80 }],
      ['b', { ...emptyStats, currentStreak: 7, longestStreak: 7, completionRate: 45.5 }],
    ]);

    const summary = summarize([a, b], stats, new Set(['b']));

    expect(summary.checkedToday).toBe(1);
    expect(summary.bestStreak).toBe(7);
    expect(summary.averageCompletion).toBe(62.8);
    expect(summary.rows.map((row) => row.title)).toEqual(['Read', 'Run']);
  });

  it('works with the goals whose stats have loaded so far', () => {
    const stats = new Map([['b', { ...emptyStats, currentStreak: 2, completionRate: 50 }]]);

    const summary = summarize([a, b], stats, new Set(['a', 'zzz']));

    expect(summary.checkedToday).toBe(1);
    expect(summary.bestStreak).toBe(2);
    expect(summary.rows).toHaveLength(1);
  });
});
