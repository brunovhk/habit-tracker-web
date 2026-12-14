import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { API_URL, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

beforeEach(() => {
  server.use(
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([])),
  );
});

async function openDrawer() {
  const user = userEvent.setup();
  renderApp();
  const toggle = await screen.findByRole('button', { name: 'Open menu' });
  await user.click(toggle);
  return { user, toggle, drawer: await screen.findByRole('dialog', { name: 'Navigation' }) };
}

describe('mobile navigation drawer', () => {
  it('is closed until the menu button is pressed', async () => {
    renderApp();

    const toggle = await screen.findByRole('button', { name: 'Open menu' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens as a labelled dialog with the links and the signed-in user', async () => {
    const { toggle, drawer } = await openDrawer();

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(drawer).getByRole('navigation', { name: 'Mobile navigation' }),
    ).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(within(drawer).getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/goals');
    expect(within(drawer).getByText('Jane')).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('closes with its close button', async () => {
    const { user, toggle, drawer } = await openDrawer();

    await user.click(within(drawer).getByRole('button', { name: 'Close menu' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the backdrop is clicked, but not when the content is', async () => {
    const { drawer } = await openDrawer();

    fireEvent.click(within(drawer).getByRole('navigation', { name: 'Mobile navigation' }));
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();

    fireEvent.click(drawer);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reports a native close (Escape) back to the shell', async () => {
    const { toggle, drawer } = await openDrawer();

    fireEvent(drawer, new Event('close'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes after following a link', async () => {
    const { user, drawer } = await openDrawer();

    await user.click(within(drawer).getByRole('link', { name: 'Goals' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes by itself when the window grows to desktop width', async () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    const matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: (_type: string, handler: (event: MediaQueryListEvent) => void) => {
        listener = handler;
      },
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    await openDrawer();

    act(() => {
      listener?.({ matches: true } as MediaQueryListEvent);
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('keeps the drawer open when the window changes but stays narrow', async () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: (_type: string, handler: (event: MediaQueryListEvent) => void) => {
          listener = handler;
        },
        removeEventListener: vi.fn(),
      })),
    );
    await openDrawer();

    act(() => {
      listener?.({ matches: false } as MediaQueryListEvent);
    });

    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
