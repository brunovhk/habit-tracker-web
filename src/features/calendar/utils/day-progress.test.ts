import { trackGoal } from '@/features/check-ins/utils/tracking';
import { makeCheckIn, makeGoal } from '@/test/api';
import { checkedByDay, dayProgress } from './day-progress';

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

describe('checkedByDay', () => {
  it('groups the goals checked in by day', () => {
    const byGoal = new Map([
      ['g1', [makeCheckIn({ date: '2026-12-09' }), makeCheckIn({ date: '2026-12-10' })]],
      ['g2', [makeCheckIn({ goalId: 'g2', date: '2026-12-09' })]],
    ]);

    const checked = checkedByDay(byGoal);

    expect([...(checked.get('2026-12-09') ?? [])]).toEqual(['g1', 'g2']);
    expect([...(checked.get('2026-12-10') ?? [])]).toEqual(['g1']);
    expect(checked.has('2026-12-11')).toBe(false);
  });
});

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
