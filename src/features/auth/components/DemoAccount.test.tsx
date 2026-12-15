import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { DemoAccount } from './DemoAccount';

describe('DemoAccount', () => {
  it('shows the credentials and fills the form on request', async () => {
    const onUse = vi.fn();
    render(<DemoAccount email="demo@example.com" password="demo-pass-123" onUse={onUse} />);

    expect(screen.getByRole('heading', { name: 'Try the demo' })).toBeInTheDocument();
    expect(screen.getByText('demo@example.com')).toBeInTheDocument();
    expect(screen.getByText('demo-pass-123')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Use' }));

    expect(onUse).toHaveBeenCalledTimes(1);
  });
});
