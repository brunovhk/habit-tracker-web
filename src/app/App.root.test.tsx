import { render, screen } from '@testing-library/react';
import { signedOutHandlers } from '@/test/api';
import { server } from '@/test/server';
import { App } from './App';

describe('App', () => {
  it('boots the router with every provider and lands visitors on the login', async () => {
    server.use(...signedOutHandlers());

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});
