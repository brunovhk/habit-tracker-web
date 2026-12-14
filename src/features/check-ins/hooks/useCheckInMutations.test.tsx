import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { API_URL, apiError, makeCheckIn } from '@/test/api';
import { createTestQueryClient, createWrapper } from '@/test/query';
import { server } from '@/test/server';
import { statsKeys } from '@/features/stats/api/stats.keys';
import { checkInKeys } from '../api/check-in.keys';
import type { CheckIn } from '../schemas/check-in.schemas';
import { useCheckIn, useUndoCheckIn } from './useCheckInMutations';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));

const GOAL = 'goal-1';
const MONTH = '2026-12';
const DAY = '2026-12-13';
const key = checkInKeys.list(GOAL, MONTH);
const earlier = makeCheckIn({ id: 'c-early', date: '2026-12-01' });

function setup(initial: CheckIn[] = [earlier]) {
  const queryClient: QueryClient = createTestQueryClient();
  queryClient.setQueryData(key, initial);
  return { queryClient, wrapper: createWrapper(queryClient) };
}

/** A response the test releases by hand, to observe the cache while the request is in flight. */
function deferred() {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { gate, release };
}

describe('useCheckIn (optimistic)', () => {
  it('shows the check-in immediately, then settles with the server data and fresh stats', async () => {
    const { queryClient, wrapper } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { gate, release } = deferred();
    const saved = makeCheckIn({ id: 'server-1', date: DAY });
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, async () => {
        await gate;
        return HttpResponse.json(saved, { status: 201 });
      }),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier, saved])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    // The request is still pending, yet the entry is already in the cache.
    await waitFor(() => {
      expect(queryClient.getQueryData<CheckIn[]>(key)?.map((entry) => entry.date)).toEqual([
        '2026-12-01',
        DAY,
      ]);
    });
    expect(result.current.isPending).toBe(true);
    expect(queryClient.getQueryData<CheckIn[]>(key)?.at(-1)?.id).toBe(`optimistic-${DAY}`);

    release();
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: key });
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: statsKeys.detail(GOAL) });
  });

  it('sends the day and the note when checking in on another day', async () => {
    const { queryClient, wrapper } = setup();
    let body: unknown;
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeCheckIn({ id: 'server-2', date: DAY, note: 'Late' }), {
          status: 201,
        });
      }),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY, note: 'Late', explicitDate: true });
    });

    await waitFor(() => {
      expect(queryClient.getQueryData<CheckIn[]>(key)?.at(-1)?.note).toBe('Late');
    });
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(body).toEqual({ date: DAY, note: 'Late' });
  });

  it('does not send a date, so the server decides today in the goal timezone', async () => {
    const { wrapper } = setup();
    let body: unknown;
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeCheckIn({ date: DAY }), { status: 201 });
      }),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(body).toEqual({});
  });

  it('rolls back and explains a duplicate day (409)', async () => {
    const { queryClient, wrapper } = setup();
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () =>
        apiError(409, `A check-in already exists for ${DAY}`),
      ),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier]);
    expect(toast.error).toHaveBeenCalledWith(`A check-in already exists for ${DAY}`, {
      description: 'Your check-in was not saved.',
    });
  });

  it('rolls back an archived goal refusal (409) with the API message', async () => {
    const { queryClient, wrapper } = setup([]);
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () =>
        apiError(409, 'Archived goals do not accept check-ins'),
      ),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([]);
    expect(toast.error).toHaveBeenCalledWith('Archived goals do not accept check-ins', {
      description: 'Your check-in was not saved.',
    });
  });

  it('rolls back on a network failure and says the server cannot be reached', async () => {
    const { queryClient, wrapper } = setup();
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.error()),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier]);
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Cannot reach the server'),
      expect.anything(),
    );
  });

  it('leaves the rate-limit message to the HTTP client toast', async () => {
    const { queryClient, wrapper } = setup();
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () => apiError(429, 'Too many requests')),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier]);
    // One toast only: the shared rate-limit toast from the HTTP client.
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('Too many requests', { id: 'rate-limit' });
  });

  it('works when the month was not loaded yet', async () => {
    const queryClient = createTestQueryClient();
    const wrapper = createWrapper(queryClient);
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () =>
        apiError(409, 'A check-in already exists'),
      ),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([])),
    );
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    // Nothing to restore, and no phantom entry is left behind.
    expect(queryClient.getQueryData<CheckIn[]>(key) ?? []).toEqual([]);
  });
});

describe('useCheckIn while offline', () => {
  it('keeps the optimistic check-in, sends nothing, and resumes when the connection returns', async () => {
    const { queryClient, wrapper } = setup();
    let posts = 0;
    const saved = makeCheckIn({ id: 'server-1', date: DAY });
    server.use(
      http.post(`${API_URL}/goals/${GOAL}/check-ins`, () => {
        posts += 1;
        return HttpResponse.json(saved, { status: 201 });
      }),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier, saved])),
    );
    act(() => {
      onlineManager.setOnline(false);
    });
    const { result } = renderHook(() => useCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    // Paused, not failed: the entry stays on screen and no request went out.
    await waitFor(() => {
      expect(result.current.isPaused).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)?.at(-1)?.id).toBe(`optimistic-${DAY}`);
    expect(posts).toBe(0);
    expect(toast.error).not.toHaveBeenCalled();

    act(() => {
      onlineManager.setOnline(true);
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(posts).toBe(1);
  });
});

describe('useUndoCheckIn (optimistic)', () => {
  const today = makeCheckIn({ id: 'c-today', date: DAY });

  it('removes the check-in immediately and refreshes stats once settled', async () => {
    const { queryClient, wrapper } = setup([earlier, today]);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { gate, release } = deferred();
    server.use(
      http.delete(`${API_URL}/goals/${GOAL}/check-ins/${DAY}`, async () => {
        await gate;
        return new HttpResponse(null, { status: 204 });
      }),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useUndoCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier]);
    });
    expect(result.current.isPending).toBe(true);

    release();
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: statsKeys.detail(GOAL) });
    });
  });

  it('keeps the removal when the day was already gone (404)', async () => {
    const { queryClient, wrapper } = setup([earlier, today]);
    server.use(
      http.delete(`${API_URL}/goals/${GOAL}/check-ins/${DAY}`, () =>
        apiError(404, `No check-in exists for ${DAY}`),
      ),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier])),
    );
    const { result } = renderHook(() => useUndoCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('restores the check-in and shows a toast when the server fails', async () => {
    const { queryClient, wrapper } = setup([earlier, today]);
    server.use(
      http.delete(`${API_URL}/goals/${GOAL}/check-ins/${DAY}`, () =>
        apiError(500, 'Database is down'),
      ),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier, today])),
    );
    const { result } = renderHook(() => useUndoCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier, today]);
    expect(toast.error).toHaveBeenCalledWith('Database is down', {
      description: 'Your check-in was not removed.',
    });
  });

  it('restores the check-in on a network failure', async () => {
    const { queryClient, wrapper } = setup([earlier, today]);
    server.use(
      http.delete(`${API_URL}/goals/${GOAL}/check-ins/${DAY}`, () => HttpResponse.error()),
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => HttpResponse.json([earlier, today])),
    );
    const { result } = renderHook(() => useUndoCheckIn(GOAL, MONTH), { wrapper });

    act(() => {
      result.current.mutate({ day: DAY });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(queryClient.getQueryData<CheckIn[]>(key)).toEqual([earlier, today]);
  });
});
