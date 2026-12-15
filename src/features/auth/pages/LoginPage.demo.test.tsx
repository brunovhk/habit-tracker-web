import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type * as envModule from '@/core/config/env';
import { signedOutHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

vi.mock('@/core/config/env', async (importOriginal) => {
  const original = await importOriginal<typeof envModule>();
  return {
    ...original,
    env: {
      ...original.env,
      VITE_DEMO_EMAIL: 'demo@example.com',
      VITE_DEMO_PASSWORD: 'demo-pass-123',
    },
  };
});

describe('LoginPage with a demo account', () => {
  it('fills the form with the demo account', async () => {
    server.use(...signedOutHandlers());
    const user = userEvent.setup();
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.click(screen.getByRole('button', { name: 'Use' }));

    expect(screen.getByLabelText('Email')).toHaveValue('demo@example.com');
    expect(screen.getByLabelText('Password')).toHaveValue('demo-pass-123');
  });
});
