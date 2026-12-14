import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MAIN_CONTENT_ID, SkipLink } from './SkipLink';

describe('SkipLink', () => {
  it('is the first tab stop, points at the main content and moves focus there', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SkipLink />
        <nav>
          <a href="/somewhere">Elsewhere</a>
        </nav>
        <main id={MAIN_CONTENT_ID} tabIndex={-1}>
          Content
        </main>
      </>,
    );

    await user.tab();
    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute('href', `#${MAIN_CONTENT_ID}`);

    await user.keyboard('{Enter}');

    expect(screen.getByRole('main')).toHaveFocus();
    // The URL stays clean: no hash is added.
    expect(window.location.hash).toBe('');
  });

  it('does nothing harmful when the target is missing', async () => {
    const user = userEvent.setup();
    render(<SkipLink />);

    await user.click(screen.getByRole('link', { name: 'Skip to main content' }));

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
  });
});
