import { makeCheckIn, makeGoal } from '@/test/api';
import { buildTimeline } from './timeline';

const read = makeGoal({ id: 'g1', title: 'Read' });
const run = makeGoal({ id: 'g2', title: 'Run', isArchived: true });
const byGoal = new Map([
  [
    'g1',
    [
      makeCheckIn({ id: 'a', goalId: 'g1', date: '2026-12-02', note: 'Chapter 3' }),
      makeCheckIn({ id: 'b', goalId: 'g1', date: '2026-12-05' }),
    ],
  ],
  ['g2', [makeCheckIn({ id: 'c', goalId: 'g2', date: '2026-12-05', note: 'Easy 5 km' })]],
]);

describe('buildTimeline', () => {
  it('groups by day, latest first, with the goals of a day in alphabetical order', () => {
    const timeline = buildTimeline([run, read], byGoal);

    expect(timeline.map((entry) => entry.day)).toEqual(['2026-12-05', '2026-12-02']);
    expect(timeline[0]?.entries.map((entry) => entry.title)).toEqual(['Read', 'Run']);
    expect(timeline[0]?.entries[1]).toMatchObject({ isArchived: true, note: 'Easy 5 km' });
  });

  it('keeps one goal', () => {
    const timeline = buildTimeline([read, run], byGoal, { goalId: 'g2' });

    expect(timeline).toHaveLength(1);
    expect(timeline[0]?.entries.map((entry) => entry.id)).toEqual(['c']);
  });

  it('keeps only the check-ins with a note', () => {
    const timeline = buildTimeline([read, run], byGoal, { onlyNotes: true });

    expect(timeline.flatMap((entry) => entry.entries.map((item) => item.id))).toEqual(['c', 'a']);
  });

  it('is empty without check-ins', () => {
    expect(buildTimeline([read], new Map())).toEqual([]);
  });
});
