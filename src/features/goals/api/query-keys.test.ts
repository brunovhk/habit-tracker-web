import { checkInKeys } from '@/features/check-ins/api/check-in.keys';
import { statsKeys } from '@/features/stats/api/stats.keys';
import { goalKeys } from './goal.keys';

describe('query key factories', () => {
  it('nests goal keys so one prefix can invalidate every goal query', () => {
    expect(goalKeys.list('active')).toEqual(['goals', 'list', 'active']);
    expect(goalKeys.detail('g1')).toEqual(['goals', 'detail', 'g1']);
    expect(goalKeys.list('all').slice(0, 1)).toEqual(goalKeys.all);
  });

  it('keys check-ins by goal and month under a per-goal prefix', () => {
    expect(checkInKeys.list('g1', '2026-12')).toEqual(['check-ins', 'list', 'g1', '2026-12']);
    expect(checkInKeys.list('g1', '2026-12').slice(0, 3)).toEqual(checkInKeys.goal('g1'));
  });

  it('keys stats by goal', () => {
    expect(statsKeys.detail('g1')).toEqual(['stats', 'g1']);
  });
});
