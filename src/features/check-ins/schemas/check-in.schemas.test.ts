import { goalStatsSchema } from '@/features/stats/schemas/stats.schemas';
import { checkInListSchema, checkInSchema } from './check-in.schemas';

describe('checkInSchema', () => {
  const checkIn = {
    id: 'c1',
    goalId: 'g1',
    date: '2026-12-01',
    note: null,
    createdAt: '2026-12-01T21:00:00.000Z',
  };

  it('parses a check-in and a month of check-ins', () => {
    expect(checkInSchema.parse(checkIn)).toEqual(checkIn);
    expect(checkInListSchema.parse([checkIn])).toHaveLength(1);
  });

  it('rejects a malformed check-in', () => {
    expect(checkInSchema.safeParse({ ...checkIn, date: 20261201 }).success).toBe(false);
  });
});

describe('goalStatsSchema', () => {
  it('parses the stats of a goal and rejects missing numbers', () => {
    const stats = { currentStreak: 3, longestStreak: 12, completionRate: 87.5, totalCheckIns: 42 };

    expect(goalStatsSchema.parse(stats)).toEqual(stats);
    expect(goalStatsSchema.safeParse({ currentStreak: 3 }).success).toBe(false);
  });
});
