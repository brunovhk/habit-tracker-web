import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { mapFieldErrors, normalizeError } from '@/core/http/api-error';
import { Button } from '@/shared/components/Button';
import { FormError } from '@/shared/components/FormError';
import { TextAreaField } from '@/shared/components/TextAreaField';
import { TextField } from '@/shared/components/TextField';
import { TimezoneField } from '@/shared/components/TimezoneField';
import { detectTimezone } from '@/shared/utils/timezones';
import { useCreateGoal, useUpdateGoal } from '../hooks/useGoalMutations';
import { goalFormSchema, type Goal, type GoalFormValues } from '../schemas/goal.schemas';

const FIELDS = ['title', 'description', 'timezone'] as const;

interface GoalFormProps {
  /** Editing an existing goal; omit to create one. */
  goal?: Goal;
  onDone: () => void;
}

export function GoalForm({ goal, onDone }: GoalFormProps) {
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: goal?.title ?? '',
      description: goal?.description ?? '',
      timezone: goal ? (goal.timezone ?? '') : detectTimezone(),
    },
  });
  const isPending = createGoal.isPending || updateGoal.isPending;

  const handleError = (error: Error) => {
    const apiError = normalizeError(error);
    if (apiError.status === 429) {
      return;
    }
    const fieldErrors = Object.entries(mapFieldErrors(apiError.messages, FIELDS));
    if (apiError.status === 400 && fieldErrors.length > 0) {
      for (const [field, message] of fieldErrors) {
        setError(field as (typeof FIELDS)[number], { message });
      }
      return;
    }
    setFormError(apiError.message);
  };

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    if (goal) {
      updateGoal.mutate(
        {
          id: goal.id,
          changes: {
            title: values.title,
            description: values.description || null,
            timezone: values.timezone || null,
          },
        },
        { onSuccess: onDone, onError: handleError },
      );
      return;
    }
    createGoal.mutate(
      {
        title: values.title,
        ...(values.description ? { description: values.description } : {}),
        ...(values.timezone ? { timezone: values.timezone } : {}),
      },
      { onSuccess: onDone, onError: handleError },
    );
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-4">
      <FormError message={formError} />
      <TextField
        label="Title"
        data-autofocus
        error={errors.title?.message}
        {...register('title')}
      />
      <TextAreaField
        label="Description (optional)"
        error={errors.description?.message}
        {...register('description')}
      />
      <TimezoneField
        hint="Your check-in days follow this timezone. Clear it to use your account timezone."
        error={errors.timezone?.message}
        {...register('timezone')}
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={isPending}>
          {goal ? 'Save changes' : 'Create goal'}
        </Button>
      </div>
    </form>
  );
}
