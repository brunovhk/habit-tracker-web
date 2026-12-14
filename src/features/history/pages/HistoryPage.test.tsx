import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import { API_URL, apiError, makeCheckIn, makeGoal, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const NOW = new Date('2026-12-14T15:00:00Z');
const read = makeGoal({
  id: 'g1',
  title: 'Read for 20 minutes',
  createdAt: '2026-11-20T12:00:00.000Z',
});
const guitar = makeGoal({
  id: 'g2',
  title: 'Play guitar',
  isArchived: true,
  createdAt: '2026-12-01T12:00:00.000Z',
});

function handlers(...overrides: HttpHandler[]) {
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([read, guitar])),
    http.get(`${API_URL}/goals/g1/check-ins`, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('month') === '2026-12'
          ? [
              makeCheckIn({ id: 'c1', goalId: 'g1', date: '2026-12-09', note: 'Chapter 3' }),
              makeCheckIn({ id: 'c2', goalId: 'g1', date: '2026-12-10' }),
            ]
          : [
              makeCheckIn({
                id: 'c0',
                goalId: 'g1',
                date: '2026-11-25',
                note: 'Started a new book',
              }),
            ],
      ),
    ),
    http.get(`${API_URL}/goals/g2/check-ins`, ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('month') === '2026-12'
          ? [makeCheckIn({ id: 'c3', goalId: 'g2', date: '2026-12-10', note: 'Scales' })]
          : [],
      ),
    ),
  ];
}

describe('HistoryPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lists the check-ins of the month by day, latest first, with their notes', async () => {
    server.use(...handlers());
    renderApp('/history');

    expect(await screen.findByText('3 check-ins in December 2026')).toBeInTheDocument();
    const days = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
    expect(days).toEqual(['Thursday, December 10, 2026', 'Wednesday, December 9, 2026']);
    expect(screen.getByText('Chapter 3')).toBeInTheDocument();
    expect(screen.getByText('Scales')).toBeInTheDocument();
    expect(screen.getByText('archived')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Read for 20 minutes' })[0]).toHaveAttribute(
      'href',
      '/goals/g1',
    );
  });

  it('filters by goal', async () => {
    server.use(...handlers());
    renderApp('/history');
    await screen.findByText('3 check-ins in December 2026');

    await userEvent.selectOptions(screen.getByLabelText('Goal'), 'Play guitar (archived)');

    expect(await screen.findByText('1 check-in in December 2026')).toBeInTheDocument();
    expect(screen.queryByText('Chapter 3')).not.toBeInTheDocument();
    expect(screen.getByText('Scales')).toBeInTheDocument();
  });

  it('keeps only the check-ins with a note', async () => {
    server.use(...handlers());
    renderApp('/history');
    await screen.findByText('3 check-ins in December 2026');

    await userEvent.click(screen.getByLabelText('Only with notes'));

    expect(await screen.findByText('2 check-ins in December 2026')).toBeInTheDocument();
  });

  it('says so when a month has nothing to show', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals/g1/check-ins`, () => HttpResponse.json([]))));
    renderApp('/history');
    await screen.findByText('1 check-in in December 2026');

    await userEvent.selectOptions(screen.getByLabelText('Goal'), 'Read for 20 minutes');
    expect(await screen.findByText('No check-ins in this month.')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Only with notes'));
    expect(screen.getByText('No check-in with a note in this month.')).toBeInTheDocument();
  });

  it('shows an earlier month and stops at the first one', async () => {
    server.use(...handlers());
    renderApp('/history');
    await screen.findByText('3 check-ins in December 2026');

    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));

    expect(await screen.findByText('1 check-in in November 2026')).toBeInTheDocument();
    expect(screen.getByText('Started a new book')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  });

  it('invites the user to create a goal when there are none', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([]))));
    renderApp('/history');

    expect(await screen.findByText('No history yet')).toBeInTheDocument();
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
    renderApp('/history');

    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Goal')).toBeInTheDocument();
  });

  it('warns when a month of check-ins fails and retries it', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/g2/check-ins`, () =>
          failing ? apiError(500, 'Boom') : HttpResponse.json([]),
        ),
      ),
    );
    renderApp('/history');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Some check-ins could not be loaded.');
    failing = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('2 check-ins in December 2026')).toBeInTheDocument();
  });
});
