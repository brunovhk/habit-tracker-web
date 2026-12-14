import { Button } from '@/shared/components/Button';
import { useAuth } from '../hooks/useAuth';

/** Shown instead of the sign-in page when the session could not be checked, so a valid one is not lost. */
export function SessionUnavailable() {
  const { retry } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div role="alert" className="max-w-sm text-center">
        <h1 className="text-xl font-semibold">We could not restore your session</h1>
        <p className="mt-2 text-sm text-slate-600">
          Too many requests were sent in a short time. You are still signed in; wait a moment and
          try again.
        </p>
        <Button className="mt-6" onClick={retry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
