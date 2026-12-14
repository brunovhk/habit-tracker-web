import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorFallback } from './ErrorFallback';

let shouldCrash = true;

function Fragile() {
  if (shouldCrash) {
    throw new Error('boom');
  }
  return <p>All good</p>;
}

beforeEach(() => {
  shouldCrash = true;
  // React logs every caught render error; keep the test output readable.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('ErrorBoundary', () => {
  it('shows the fallback instead of blanking the page, keeping its siblings', () => {
    render(
      <div>
        <nav aria-label="Main navigation">Menu</nav>
        <ErrorBoundary fallback={(reset) => <ErrorFallback onRetry={reset} />}>
          <Fragile />
        </ErrorBoundary>
      </div>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/');
  });

  it('renders the children again after "Try again" once the cause is gone', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary fallback={(reset) => <ErrorFallback onRetry={reset} />}>
        <Fragile />
      </ErrorBoundary>,
    );

    shouldCrash = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('All good')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps showing the fallback if the problem is still there', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary fallback={(reset) => <ErrorFallback onRetry={reset} />}>
        <Fragile />
      </ErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
