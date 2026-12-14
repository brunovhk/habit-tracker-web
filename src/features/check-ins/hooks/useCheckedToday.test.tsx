import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { todayIn } from '@/shared/utils/dates';
import { API_URL, makeCheckIn, makeGoal } from '@/test/api';
import { createWrapper } from '@/test/query';
import { server } from '@/test/server';
import { useCheckedToday } from './useCheckedToday';

const timezone = 'America/Sao_Paulo';
const today = todayIn(timezone);
const done = makeGoal({ id: 'g1' });
const waiting = makeGoal({ id: 'g2' });

describe('useCheckedToday', () => {
  it('lists the goals that already have a check-in for today', async () => {
    server.use(
      http.get(`${API_URL}/goals/g1/check-ins`, () =>
        HttpResponse.json([makeCheckIn({ goalId: 'g1', date: today })]),
      ),
      http.get(`${API_URL}/goals/g2/check-ins`, () =>
        HttpResponse.json([makeCheckIn({ goalId: 'g2', date: '2020-01-01' })]),
      ),
    );

    const { result } = renderHook(() => useCheckedToday([done, waiting], timezone), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
    expect([...result.current.checked]).toEqual(['g1']);
  });

  it('reports nothing checked while the month has not loaded', () => {
    server.use(http.get(`${API_URL}/goals/:id/check-ins`, () => new Promise(() => undefined)));

    const { result } = renderHook(() => useCheckedToday([done], timezone), {
      wrapper: createWrapper(),
    });

    expect(result.current.checked.size).toBe(0);
    expect(result.current.isPending).toBe(true);
  });
});
