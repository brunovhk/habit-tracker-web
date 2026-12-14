import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { API_URL, apiError, makeCheckIn } from '@/test/api';
import { createWrapper } from '@/test/query';
import { server } from '@/test/server';
import { useGoalsCheckIns } from './useGoalsCheckIns';

describe('useGoalsCheckIns', () => {
  it('gathers the months of every goal under its goal id', async () => {
    server.use(
      http.get(`${API_URL}/goals/:id/check-ins`, ({ params, request }) => {
        const month = new URL(request.url).searchParams.get('month') ?? '';
        return HttpResponse.json([
          makeCheckIn({
            id: `${String(params.id)}-${month}`,
            goalId: String(params.id),
            date: `${month}-02`,
          }),
        ]);
      }),
    );
    const { result } = renderHook(() => useGoalsCheckIns(['g1', 'g2'], ['2026-11', '2026-12']), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
    expect(result.current.byGoal.get('g1')?.map((checkIn) => checkIn.date)).toEqual([
      '2026-11-02',
      '2026-12-02',
    ]);
    expect(result.current.byGoal.get('g2')).toHaveLength(2);
    expect(result.current.isError).toBe(false);
  });

  it('reports a failed month and retries only that one', async () => {
    let failing = true;
    server.use(
      http.get(`${API_URL}/goals/g1/check-ins`, () =>
        failing ? apiError(500, 'Boom') : HttpResponse.json([makeCheckIn()]),
      ),
    );
    const { result } = renderHook(() => useGoalsCheckIns(['g1'], ['2026-12']), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    failing = false;
    result.current.refetch();

    await waitFor(() => {
      expect(result.current.byGoal.get('g1')).toHaveLength(1);
    });
    expect(result.current.isError).toBe(false);
  });

  it('is empty without goals', () => {
    const { result } = renderHook(() => useGoalsCheckIns([], ['2026-12']), {
      wrapper: createWrapper(),
    });

    expect(result.current.byGoal.size).toBe(0);
    expect(result.current.isPending).toBe(false);
  });
});
