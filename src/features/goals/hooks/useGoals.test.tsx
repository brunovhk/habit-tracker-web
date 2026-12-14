import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { API_URL, apiError, makeGoal } from '@/test/api';
import { createWrapper } from '@/test/query';
import { server } from '@/test/server';
import { useGoal, useGoals } from './useGoals';

describe('useGoals', () => {
  it('loads and validates the goal list for a filter', async () => {
    const goals = [makeGoal(), makeGoal({ id: 'goal-2', isArchived: true })];
    server.use(http.get(`${API_URL}/goals`, () => HttpResponse.json(goals)));

    const { result } = renderHook(() => useGoals('all'), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toEqual(goals);
  });

  it('fails on a response that does not match the goal contract', async () => {
    server.use(http.get(`${API_URL}/goals`, () => HttpResponse.json([{ id: 'goal-1' }])));

    const { result } = renderHook(() => useGoals('active'), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});

describe('useGoal', () => {
  it('loads one goal by id', async () => {
    const goal = makeGoal({ id: 'goal-9', title: 'Stretch' });
    server.use(http.get(`${API_URL}/goals/goal-9`, () => HttpResponse.json(goal)));

    const { result } = renderHook(() => useGoal('goal-9'), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toEqual(goal);
  });

  it('surfaces a 404 for an unknown goal', async () => {
    server.use(http.get(`${API_URL}/goals/missing`, () => apiError(404, 'Goal not found')));

    const { result } = renderHook(() => useGoal('missing'), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.error).toMatchObject({ status: 404 });
  });
});
