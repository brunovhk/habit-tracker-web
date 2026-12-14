import { trackGoal } from '@/features/check-ins/utils/tracking';
import { makeGoal } from '@/test/api';
import { dayProgress } from './day-progress';

const NOW = new Date('2026-12-14T15:00:00Z');
const read = trackGoal(
  makeGoal({ id: 'g1', createdAt: '2026-12-01T12:00:00.000Z' }),
  'UTC',
  [],
  NOW,
);
const run = trackGoal(
  makeGoal({ id: 'g2', createdAt: '2026-12-08T12:00:00.000Z' }),
  'UTC',
  [],
  NOW,
);

describe('dayProgress', () => {
  const checked = new Map([['2026-12-09', new Set(['g1'])]]);

  it('counts the goals that were checked in against the goals that counted', () => {
    expect(dayProgress([read, run], checked, '2026-12-09')).toEqual({ done: 1, total: 2 });
  });

  it('does not count a goal before it was created', () => {
    expect(dayProgress([read, run], checked, '2026-12-03')).toEqual({ done: 0, total: 1 });
  });

  it('has nothing to count in the future', () => {
    expect(dayProgress([read, run], checked, '2026-12-20')).toEqual({ done: 0, total: 0 });
  });
});
