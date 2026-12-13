import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { mapFieldErrors, normalizeError } from '@/core/http/api-error';
import { Button } from '@/shared/components/Button';
import { TextField } from '@/shared/components/TextField';
import { FormError } from '../components/FormError';
import { useRegister } from '../hooks/useAuthMutations';
import { isValidTimezone, registerSchema, type RegisterValues } from '../schemas/auth.schemas';

const FIELDS = ['name', 'email', 'password', 'timezone'] as const;

function detectTimezone(): string {
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isValidTimezone(detected) ? detected : 'UTC';
}

export function RegisterPage() {
  const registerAccount = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const timezones = useMemo(() => {
    const supported = Intl.supportedValuesOf('timeZone');
    return supported.includes('UTC') ? supported : ['UTC', ...supported];
  }, []);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      timezone: detectTimezone(),
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    registerAccount.mutate(
      {
        email: values.email,
        password: values.password,
        timezone: values.timezone,
        ...(values.name ? { name: values.name } : {}),
      },
      {
        onError: (error) => {
          const apiError = normalizeError(error);
          if (apiError.status === 429) {
            return;
          }
          if (apiError.status === 409) {
            setError('email', { message: 'This email is already registered.' });
            return;
          }
          const fieldErrors = mapFieldErrors(apiError.messages, FIELDS);
          const entries = Object.entries(fieldErrors);
          if (apiError.status === 400 && entries.length > 0) {
            for (const [field, message] of entries) {
              setError(field as (typeof FIELDS)[number], { message });
            }
            return;
          }
          setFormError(apiError.message);
        },
      },
    );
  });

  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">Track your habits and keep your streaks alive.</p>

      <form onSubmit={(event) => void onSubmit(event)} noValidate className="mt-6 space-y-4">
        <FormError message={formError} />
        <TextField
          label="Name (optional)"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <TextField
          label="Timezone"
          list="timezones"
          autoComplete="off"
          hint="Your check-in days follow this timezone."
          error={errors.timezone?.message}
          {...register('timezone')}
        />
        <datalist id="timezones">
          {timezones.map((timezone) => (
            <option key={timezone} value={timezone} />
          ))}
        </datalist>
        <Button type="submit" loading={registerAccount.isPending} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
