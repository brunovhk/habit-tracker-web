import { Button } from '@/shared/components/Button';

interface DemoAccountProps {
  email: string;
  password: string;
  onUse: () => void;
}

/** Lets a visitor fill the sign-in form with the public demo account. */
export function DemoAccount({ email, password, onUse }: DemoAccountProps) {
  return (
    <section aria-labelledby="demo-title" className="mt-8 border-t border-slate-200 pt-6">
      <h2 id="demo-title" className="text-sm font-semibold">
        Try the demo
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Sign in with this account to look around. All the data is fictional.
      </p>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <dl className="min-w-0 text-sm">
          <div className="truncate">
            <dt className="sr-only">Email</dt>
            <dd className="font-medium text-slate-900">{email}</dd>
          </div>
          <div className="mt-0.5 text-slate-600">
            <dt className="inline">Password: </dt>
            <dd className="inline font-mono text-slate-900">{password}</dd>
          </div>
        </dl>
        <Button type="button" variant="secondary" onClick={onUse}>
          Use
        </Button>
      </div>
    </section>
  );
}
