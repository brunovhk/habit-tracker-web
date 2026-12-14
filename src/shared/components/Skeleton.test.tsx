import { render, screen } from '@testing-library/react';
import { LoadingRegion, Skeleton } from './Skeleton';

describe('LoadingRegion', () => {
  it('announces what is loading and hides the decorative blocks', () => {
    render(
      <LoadingRegion label="Loading goals">
        <Skeleton className="h-4" />
      </LoadingRegion>,
    );

    const region = screen.getByRole('status', { name: '' });
    expect(region).toHaveTextContent('Loading goals');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('stops pulsing when the user prefers reduced motion', () => {
    const { container } = render(<Skeleton className="h-4 w-10" />);

    expect(container.firstElementChild).toHaveClass(
      'animate-pulse',
      'motion-reduce:animate-none',
      'h-4',
      'w-10',
    );
  });
});
