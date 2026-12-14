import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import { API_URL, apiError, makeCheckIn, makeGoal, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const goal = makeGoal({
  id: 'goal-1',
  title: 'Read for 20 minutes',
  description: 'Any book counts.',
});
const stats = { currentStreak: 5, longestStreak: 12, completionRate: 87.5, totalCheckIns: 42 };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T15:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

function handlers(...overrides: HttpHandler[]) {
  // The first matching handler wins, so overrides go before the defaults.
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals/${goal.id}`, () => HttpResponse.json(goal)),
    http.get(`${API_URL}/goals/${goal.id}/stats`, () => HttpResponse.json(stats)),
    http.get(`${API_URL}/goals/${goal.id}/check-ins`, () =>
      HttpResponse.json([makeCheckIn({ date: '2026-12-13' })]),
    ),
  ];
}

describe('GoalDetailPage', () => {
  it('titles the tab with the goal name', async () => {
    server.use(...handlers());
    renderApp('/goals/goal-1');

    await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' });

    expect(document.title).toBe('Read for 20 minutes · Habit Tracker');
  });

  it('shows a page-shaped placeholder while the goal loads', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/${goal.id}`, async () => {
          await new Promise((resolve) => setTimeout(resolve, 50));
          return HttpResponse.json(goal);
        }),
      ),
    );
    renderApp('/goals/goal-1');

    expect(await screen.findByText('Loading goal')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeInTheDocument();
  });

  it('shows the goal, its stats and the check-in calendar', async () => {
    server.use(...handlers());
    renderApp('/goals/goal-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Any book counts.')).toBeInTheDocument();
    expect(screen.getByText('America/Sao_Paulo')).toBeInTheDocument();
    const tile = (name: string) => within(screen.getByRole('group', { name }));
    expect(await tile('Current streak').findByText('5')).toBeInTheDocument();
    expect(tile('Longest streak').getByText('12')).toBeInTheDocument();
    expect(tile('Completion rate').getByText('87.5%')).toBeInTheDocument();
    expect(tile('Total check-ins').getByText('42')).toBeInTheDocument();
    expect(
      await screen.findByRole('gridcell', { name: /December 13, 2026: checked in/ }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: "Undo today's check-in" }),
    ).toBeInTheDocument();
  });

  it('links back to the goals list and is reachable from a goal card', async () => {
    const user = userEvent.setup();
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([goal]))));
    renderApp('/goals');

    await user.click(await screen.findByRole('link', { name: 'Read for 20 minutes' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'All goals' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
  });

  it('disables the check-in of an archived goal', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/${goal.id}`, () =>
          HttpResponse.json({ ...goal, isArchived: true }),
        ),
        http.get(`${API_URL}/goals/${goal.id}/check-ins`, () => HttpResponse.json([])),
      ),
    );
    renderApp('/goals/goal-1');

    expect(await screen.findByText('Archived')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Check in today' })).toBeDisabled();
  });

  it('uses the goal timezone for the calendar', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/${goal.id}`, () =>
          HttpResponse.json({ ...goal, timezone: 'Pacific/Kiritimati' }),
        ),
        http.get(`${API_URL}/goals/${goal.id}/check-ins`, () => HttpResponse.json([])),
      ),
    );
    renderApp('/goals/goal-1');

    expect(await screen.findByText('Pacific/Kiritimati')).toBeInTheDocument();
    // Dec 14 already started there.
    expect(
      await screen.findByRole('gridcell', { name: /Monday, December 14, 2026: no check-in/ }),
    ).toBeInTheDocument();
  });

  it('explains a goal that does not exist', async () => {
    server.use(
      http.get(`${API_URL}/goals/missing`, () => apiError(404, 'Goal not found')),
      ...signedInHandlers(),
    );
    renderApp('/goals/missing');

    expect(await screen.findByRole('heading', { name: 'Goal not found' })).toBeInTheDocument();
    expect(document.title).toBe('Goal not found · Habit Tracker');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('offers a retry when the goal fails to load', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/${goal.id}`, () => {
          calls += 1;
          // The app retries a failed query once before showing the error.
          return calls <= 2 ? apiError(500, 'Database is down') : HttpResponse.json(goal);
        }),
      ),
    );
    renderApp('/goals/goal-1');

    expect(
      await screen.findByRole('heading', { name: 'Could not load the goal' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Database is down');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeInTheDocument();
  });

  it('keeps showing the goal when only the stats fail', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/${goal.id}/stats`, () => apiError(500, 'Stats are down')),
      ),
    );
    renderApp('/goals/goal-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Read for 20 minutes' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Stats are down', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(
      within(screen.getByText('Current streak').closest('div') as HTMLElement).getByText(
        'Current streak',
      ),
    ).toBeInTheDocument();
  });
});
