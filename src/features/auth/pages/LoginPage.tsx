import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { normalizeError } from '@/core/http/api-error';
import { Button } from '@/shared/components/Button';
import { TextField } from '@/shared/components/TextField';
import { FormError } from '@/shared/components/FormError';
import { useLogin } from '../hooks/useAuthMutations';
import { loginSchema, type LoginValues } from '../schemas/auth.schemas';
import { usePageTitle } from '@/shared/hooks/usePageTitle';

export function LoginPage() {
  usePageTitle('Sign in');
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    login.mutate(values, {
      onError: (error) => {
        const apiError = normalizeError(error);
        // A 429 is already announced by a toast.
        if (apiError.status !== 429) {
          setFormError(apiError.status === 401 ? 'Invalid email or password.' : apiError.message);
        }
      },
    });
  });

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600">Welcome back. Pick up where you left off.</p>

      <form onSubmit={(event) => void onSubmit(event)} noValidate className="mt-6 space-y-4">
        <FormError message={formError} />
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
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" loading={login.isPending} className="w-full">
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{' '}
        <Link to="/register" className="font-medium text-indigo-600 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
