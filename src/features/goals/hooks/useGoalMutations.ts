import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { checkInKeys } from '@/features/check-ins/api/check-in.keys';
import { statsKeys } from '@/features/stats/api/stats.keys';
import {
  createGoal,
  deleteGoal,
  updateGoal,
  type CreateGoalPayload,
  type UpdateGoalPayload,
} from '../api/goals.api';
import { goalKeys } from '../api/goal.keys';
import type { Goal } from '../schemas/goal.schemas';

export function useCreateGoal() {
  const queryClient = useQueryClient();

  return useMutation<Goal, Error, CreateGoalPayload>({
    mutationFn: createGoal,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: goalKeys.all });
      toast.success('Goal created');
    },
  });
}

interface UpdateGoalVariables {
  id: string;
  changes: UpdateGoalPayload;
  /** Shown as a toast when the update succeeds. */
  successMessage?: string;
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();

  return useMutation<Goal, Error, UpdateGoalVariables>({
    mutationFn: ({ id, changes }) => updateGoal(id, changes),
    onSuccess: async (_goal, { id, successMessage }) => {
      // A new timezone moves "today", and archiving changes what a goal accepts.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: goalKeys.all }),
        queryClient.invalidateQueries({ queryKey: checkInKeys.goal(id) }),
        queryClient.invalidateQueries({ queryKey: statsKeys.detail(id) }),
      ]);
      toast.success(successMessage ?? 'Goal updated');
    },
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteGoal(id),
    onSuccess: async (_result, id) => {
      queryClient.removeQueries({ queryKey: checkInKeys.goal(id) });
      queryClient.removeQueries({ queryKey: statsKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: goalKeys.all });
      toast.success('Goal deleted');
    },
  });
}
