import { goalStatsSchema } from './stats.schemas';

describe('goalStatsSchema', () => {
  it('accepts the four numbers the API reports', () => {
    const stats = { currentStreak: 3, longestStreak: 9, completionRate: 62.5, totalCheckIns: 20 };

    expect(goalStatsSchema.parse(stats)).toEqual(stats);
  });

  it('rejects a payload with a missing or non-numeric field', () => {
    expect(goalStatsSchema.safeParse({ currentStreak: 3 }).success).toBe(false);
    expect(
      goalStatsSchema.safeParse({
        currentStreak: '3',
        longestStreak: 9,
        completionRate: 62,
        totalCheckIns: 20,
      }).success,
    ).toBe(false);
  });
});
