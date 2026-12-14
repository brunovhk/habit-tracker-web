import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { normalizeError } from '@/core/http/api-error';
import { statsKeys } from '@/features/stats/api/stats.keys';
import { checkInKeys } from '../api/check-in.keys';
import { createCheckIn, deleteCheckIn } from '../api/check-ins.api';
import type { CheckIn } from '../schemas/check-in.schemas';

interface CheckInVariables {
  /** The calendar day, in the goal's timezone, the entry is shown for. */
  day: string;
}

interface CreateVariables extends CheckInVariables {
  /** Saved with the check-in. */
  note?: string;
  /** Send `day` to the API, to check in on a day that is not today. */
  explicitDate?: boolean;
}

interface OptimisticContext {
  previous: CheckIn[] | undefined;
}

const OPTIMISTIC_ID_PREFIX = 'optimistic-';

function restore(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  context: OptimisticContext | undefined,
): void {
  if (context) {
    // A month that was not loaded yet has no snapshot: it goes back to "no check-ins".
    queryClient.setQueryData<CheckIn[]>(queryKey, context.previous ?? []);
  }
}

function reportFailure(error: unknown, fallback: string): void {
  const apiError = normalizeError(error);
  // A 429 is already announced by the HTTP client.
  if (apiError.status !== 429) {
    toast.error(apiError.message, { description: fallback });
  }
}

/**
 * Checking in shows up immediately: the entry is added to the cached month, rolled back
 * with a toast when the API refuses it, and the real data is refetched once settled.
 */
export function useCheckIn(goalId: string, month: string) {
  const queryClient = useQueryClient();
  const queryKey = checkInKeys.list(goalId, month);

  return useMutation<CheckIn, Error, CreateVariables, OptimisticContext>({
    // The server decides "today" in the goal's timezone, so the day is only sent for another day.
    mutationFn: ({ day, note, explicitDate }) =>
      createCheckIn(goalId, {
        ...(explicitDate ? { date: day } : {}),
        ...(note ? { note } : {}),
      }),
    onMutate: async ({ day, note }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<CheckIn[]>(queryKey);
      const optimistic: CheckIn = {
        id: `${OPTIMISTIC_ID_PREFIX}${day}`,
        goalId,
        date: day,
        note: note ?? null,
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<CheckIn[]>(queryKey, (current = []) => [...current, optimistic]);
      return { previous };
    },
    onError: (error, _variables, context) => {
      restore(queryClient, queryKey, context);
      reportFailure(error, 'Your check-in was not saved.');
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: statsKeys.detail(goalId) }),
      ]);
    },
  });
}

/** Undoing a check-in follows the same optimistic flow, removing the day instead. */
export function useUndoCheckIn(goalId: string, month: string) {
  const queryClient = useQueryClient();
  const queryKey = checkInKeys.list(goalId, month);

  return useMutation({
    mutationFn: async ({ day }: CheckInVariables): Promise<void> => {
      try {
        await deleteCheckIn(goalId, day);
      } catch (error: unknown) {
        // A day that is already gone is exactly what the user asked for.
        if (normalizeError(error).status !== 404) {
          throw error;
        }
      }
    },
    onMutate: async ({ day }): Promise<OptimisticContext> => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<CheckIn[]>(queryKey);
      queryClient.setQueryData<CheckIn[]>(queryKey, (current = []) =>
        current.filter((checkIn) => checkIn.date !== day),
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      restore(queryClient, queryKey, context);
      reportFailure(error, 'Your check-in was not removed.');
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: statsKeys.detail(goalId) }),
      ]);
    },
  });
}
