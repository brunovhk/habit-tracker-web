import { makeCheckIn, makeGoal } from '@/test/api';
import { checkedByDay, goalsOnDay, trackGoal } from './tracking';

const NOW = new Date('2026-12-14T15:00:00Z');

describe('trackGoal', () => {
  it('starts on the creation day, in the goal timezone', () => {
    // 01:00 UTC on the 2nd is still the 1st in São Paulo.
    const goal = makeGoal({ createdAt: '2026-12-02T01:00:00.000Z' });

    expect(trackGoal(goal, 'America/Sao_Paulo', [], NOW)).toMatchObject({
      start: '2026-12-01',
      today: '2026-12-14',
      timezone: 'America/Sao_Paulo',
    });
  });

  it('prefers the goal timezone over the owner timezone', () => {
    const goal = makeGoal({ timezone: 'Pacific/Auckland', createdAt: '2026-12-01T12:00:00.000Z' });

    expect(trackGoal(goal, 'America/Sao_Paulo', [], NOW)).toMatchObject({
      timezone: 'Pacific/Auckland',
      today: '2026-12-15',
    });
  });

  it('starts at an earlier check-in', () => {
    const goal = makeGoal({ createdAt: '2026-12-10T12:00:00.000Z' });
    const earlier = makeCheckIn({ date: '2026-12-03' });

    expect(trackGoal(goal, 'UTC', [makeCheckIn({ date: '2026-12-11' }), earlier], NOW).start).toBe(
      '2026-12-03',
    );
  });
});

describe('goalsOnDay', () => {
  const old = trackGoal(
    makeGoal({ id: 'old', createdAt: '2026-12-01T12:00:00.000Z' }),
    'UTC',
    [],
    NOW,
  );
  const recent = trackGoal(
    makeGoal({ id: 'recent', createdAt: '2026-12-10T12:00:00.000Z' }),
    'UTC',
    [],
    NOW,
  );

  it('leaves out days before a goal was created and days after its today', () => {
    expect(goalsOnDay([old, recent], '2026-12-05').map((item) => item.goal.id)).toEqual(['old']);
    expect(goalsOnDay([old, recent], '2026-12-10').map((item) => item.goal.id)).toEqual([
      'old',
      'recent',
    ]);
    expect(goalsOnDay([old, recent], '2026-12-15')).toEqual([]);
  });
});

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
