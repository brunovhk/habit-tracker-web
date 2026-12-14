import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import { API_URL, apiError, makeCheckIn, makeGoal, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

// Monday the 14th, noon in São Paulo.
const NOW = new Date('2026-12-14T15:00:00Z');
const read = makeGoal({ id: 'g1', title: 'Read', createdAt: '2026-12-07T12:00:00.000Z' });
const run = makeGoal({ id: 'g2', title: 'Run', createdAt: '2026-12-10T12:00:00.000Z' });

function handlers(...overrides: HttpHandler[]) {
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([read, run])),
    http.get(`${API_URL}/goals/g1/check-ins`, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('month') === '2026-12'
          ? [
              makeCheckIn({ id: 'a', goalId: 'g1', date: '2026-12-08' }),
              makeCheckIn({ id: 'b', goalId: 'g1', date: '2026-12-10' }),
            ]
          : [],
      ),
    ),
    http.get(`${API_URL}/goals/g2/check-ins`, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('month') === '2026-12'
          ? [makeCheckIn({ id: 'c', goalId: 'g2', date: '2026-12-10' })]
          : [],
      ),
    ),
  ];
}

async function tile(name: string) {
  return within(await screen.findByRole('group', { name }));
}

describe('InsightsPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('summarizes the period across all goals', async () => {
    server.use(...handlers());
    renderApp('/insights');

    // Dec 8 (1 of 1 goal) and Dec 10 (2 of 2): three check-ins on two days, both of them perfect.
    expect(await (await tile('Check-ins')).findByText('3')).toBeInTheDocument();
    expect((await tile('Active days')).getByText('2')).toBeInTheDocument();
    // Tuesday the 8th and Thursday the 10th are both at 100%: the earlier weekday wins.
    expect((await tile('Perfect days')).getByText('2', { selector: 'p' })).toBeInTheDocument();
    expect((await tile('Best weekday')).getByText('Tuesday')).toBeInTheDocument();
  });

  it('shows the heatmap and the charts with their tables', async () => {
    server.use(...handlers());
    renderApp('/insights');

    expect(
      await screen.findByRole('img', { name: /Activity heatmap: 3 check-ins in 3 months/ }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('table', { name: 'Completion rate by weekday' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('table', { name: 'Completion rate by month' }),
    ).toBeInTheDocument();
    const byGoal = within(await screen.findByRole('table', { name: 'Completion rate per goal' }));
    // Read counted Dec 7 to 13 (2 of 7 days); Run counted Dec 10 to 13 (1 of 4).
    expect(byGoal.getByRole('row', { name: 'Read 28.6%' })).toBeInTheDocument();
    expect(byGoal.getByRole('row', { name: 'Run 25%' })).toBeInTheDocument();
  });

  it('changes the period', async () => {
    server.use(...handlers());
    renderApp('/insights');
    await screen.findByRole('img', { name: /in 3 months/ });

    await userEvent.click(screen.getByRole('button', { name: 'This month' }));

    expect(await screen.findByRole('img', { name: /3 check-ins in 1 month/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'This month' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '3 months' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await userEvent.click(screen.getByRole('button', { name: '6 months' }));
    expect(await screen.findByRole('img', { name: /in 6 months/ })).toBeInTheDocument();
  });

  it('says there is no weekday data yet without check-ins', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, () =>
          HttpResponse.json([makeGoal({ id: 'g1', createdAt: '2026-12-14T12:00:00.000Z' })]),
        ),
        http.get(`${API_URL}/goals/g1/check-ins`, () => HttpResponse.json([])),
      ),
    );
    renderApp('/insights');

    expect((await tile('Best weekday')).getByText('no data yet')).toBeInTheDocument();
    expect((await tile('Check-ins')).getByText('0')).toBeInTheDocument();
  });

  it('invites the user to create a goal when there are none', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([]))));
    renderApp('/insights');

    expect(await screen.findByText('Nothing to analyse yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create your first goal' })).toHaveAttribute(
      'href',
      '/goals',
    );
  });

  it('offers a retry when the goals cannot be loaded', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, () =>
          failing ? apiError(500, 'Boom') : HttpResponse.json([read]),
        ),
      ),
    );
    renderApp('/insights');

    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('group', { name: 'Check-ins' })).toBeInTheDocument();
  });

  it('warns that the numbers may be low when a month fails, and retries it', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/g2/check-ins`, ({ request }) =>
          failing && new URL(request.url).searchParams.get('month') === '2026-11'
            ? apiError(500, 'Boom')
            : HttpResponse.json([]),
        ),
      ),
    );
    renderApp('/insights');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('the numbers below may be low');
    failing = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    await screen.findByRole('group', { name: 'Check-ins' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
