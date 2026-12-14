import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { todayIn } from '@/shared/utils/dates';
import {
  API_URL,
  apiError,
  emptyStats,
  makeCheckIn,
  makeGoal,
  signedInHandlers,
  testUser,
} from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

vi.mock('sonner', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } };
});

const goal = makeGoal({ title: 'Read for 20 minutes', description: 'Any book counts.' });
const today = todayIn(testUser.timezone);

function goalsHandlers(goals = [goal], checkIns = [makeCheckIn({ date: '2026-12-01' })]) {
  return [
    http.get(`${API_URL}/goals`, () => HttpResponse.json(goals)),
    http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json(checkIns)),
    http.get(`${API_URL}/goals/:id/stats`, () =>
      HttpResponse.json({ ...emptyStats, currentStreak: 3 }),
    ),
  ];
}

async function openGoals(...handlers: ReturnType<typeof goalsHandlers>) {
  server.use(...signedInHandlers(), ...(handlers.length > 0 ? handlers : goalsHandlers()));
  const user = userEvent.setup();
  renderApp('/goals');
  await screen.findByRole('heading', { level: 1, name: 'Goals' });
  return user;
}

describe('GoalsPage list', () => {
  it('shows card placeholders while the goals load, then the goals', async () => {
    server.use(
      ...signedInHandlers(),
      http.get(`${API_URL}/goals`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json([goal]);
      }),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json([])),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
    );
    renderApp('/goals');

    expect(await screen.findByText('Loading goals')).toBeInTheDocument();
    expect(await screen.findByText('Read for 20 minutes')).toBeInTheDocument();
    expect(screen.queryByText('Loading goals')).not.toBeInTheDocument();
  });

  it('lists goals with their streak, timezone and description', async () => {
    await openGoals();

    expect(await screen.findByText('Read for 20 minutes')).toBeInTheDocument();
    expect(screen.getByText('Any book counts.')).toBeInTheDocument();
    expect(await screen.findByText('3-day streak')).toBeInTheDocument();
    // A goal without its own timezone follows the account's.
    expect(screen.getByText(testUser.timezone)).toBeInTheDocument();
  });

  it('is reachable from the navigation', async () => {
    server.use(...signedInHandlers(), ...goalsHandlers());
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('link', { name: 'Goals' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
  });

  it('shows an empty state with a call to action', async () => {
    await openGoals(...goalsHandlers([]));

    expect(await screen.findByText('No active goals yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'New goal' })).toHaveLength(2);
  });

  it('asks the API for the selected archive state', async () => {
    const requested: (string | null)[] = [];
    const user = await openGoals(
      http.get(`${API_URL}/goals`, ({ request }) => {
        requested.push(new URL(request.url).searchParams.get('archived'));
        return HttpResponse.json([]);
      }),
    );

    await screen.findByText('No active goals yet');
    await user.click(screen.getByRole('button', { name: 'Archived' }));
    expect(await screen.findByText('No archived goals')).toBeInTheDocument();
    // Nothing to create from the archive, so the empty state offers no action.
    expect(
      within(screen.getByText('No archived goals').closest('div') ?? document.body).queryByRole(
        'button',
      ),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(await screen.findByText('No goals yet')).toBeInTheDocument();

    expect(requested).toEqual(['false', 'true', null]);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('reports a failed load and lets the user try again', async () => {
    let calls = 0;
    const user = await openGoals(
      http.get(`${API_URL}/goals`, () => {
        calls += 1;
        // The app retries a failed query once before showing the error.
        return calls <= 2 ? apiError(500, 'Database is down') : HttpResponse.json([goal]);
      }),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json([])),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
    );

    expect(await screen.findByRole('alert', {}, { timeout: 4000 })).toHaveTextContent(
      'Database is down',
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Read for 20 minutes')).toBeInTheDocument();
  });
});

describe('GoalsPage create and edit', () => {
  it('validates the form before calling the API', async () => {
    const user = await openGoals();
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    // Focus starts on the title, not on the close button.
    expect(within(dialog).getByLabelText('Title')).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Create goal' }));

    expect(await within(dialog).findByText('Enter a title')).toBeInTheDocument();
  });

  it('creates a goal with the browser timezone by default and refreshes the list', async () => {
    let body: unknown;
    const created = makeGoal({ id: 'goal-2', title: 'Run' });
    let goals = [goal];
    const user = await openGoals(
      http.get(`${API_URL}/goals`, () => HttpResponse.json(goals)),
      http.post(`${API_URL}/goals`, async ({ request }) => {
        body = await request.json();
        goals = [created, goal];
        return HttpResponse.json(created, { status: 201 });
      }),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json([])),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    await user.type(within(dialog).getByLabelText('Title'), 'Run');
    await user.click(within(dialog).getByRole('button', { name: 'Create goal' }));

    expect(await screen.findByText('Run')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(body).toEqual({
      title: 'Run',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    expect(toast.success).toHaveBeenCalledWith('Goal created');
  });

  it('maps server validation messages onto the form fields', async () => {
    const user = await openGoals(
      ...goalsHandlers(),
      http.post(`${API_URL}/goals`, () => apiError(400, ['title must be shorter than 121'])),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    await user.type(within(dialog).getByLabelText('Title'), 'Run');
    await user.click(within(dialog).getByRole('button', { name: 'Create goal' }));

    expect(await within(dialog).findByText('title must be shorter than 121')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows other failures as a form-level alert and keeps the dialog open', async () => {
    const user = await openGoals(
      ...goalsHandlers(),
      http.post(`${API_URL}/goals`, () => apiError(500, 'Database is down')),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    await user.type(within(dialog).getByLabelText('Title'), 'Run');
    await user.click(within(dialog).getByRole('button', { name: 'Create goal' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Database is down');
  });

  it('leaves the rate-limit message to the toast and keeps the dialog open without an alert', async () => {
    const user = await openGoals(
      ...goalsHandlers(),
      http.post(`${API_URL}/goals`, () => apiError(429, 'Too many requests')),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    await user.type(within(dialog).getByLabelText('Title'), 'Run');
    await user.click(within(dialog).getByRole('button', { name: 'Create goal' }));

    expect(await within(dialog).findByRole('button', { name: 'Create goal' })).toBeEnabled();
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('closes the form without saving when cancelled', async () => {
    const user = await openGoals();
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'New goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'New goal' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('edits a goal, clearing the description and timezone with null', async () => {
    let patch: unknown;
    const withOwn = makeGoal({ description: 'Any book counts.', timezone: 'Europe/Lisbon' });
    const user = await openGoals(
      ...goalsHandlers([withOwn]),
      http.patch(`${API_URL}/goals/${withOwn.id}`, async ({ request }) => {
        patch = await request.json();
        return HttpResponse.json({ ...withOwn, title: 'Read more' });
      }),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'Edit Read for 20 minutes' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit goal' });
    expect(within(dialog).getByLabelText('Title')).toHaveValue('Read for 20 minutes');
    expect(within(dialog).getByLabelText('Timezone')).toHaveValue('Europe/Lisbon');
    await user.clear(within(dialog).getByLabelText('Title'));
    await user.type(within(dialog).getByLabelText('Title'), 'Read more');
    await user.clear(within(dialog).getByLabelText('Description (optional)'));
    await user.clear(within(dialog).getByLabelText('Timezone'));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(patch).toEqual({ title: 'Read more', description: null, timezone: null });
    });
    expect(toast.success).toHaveBeenCalledWith('Goal updated');
  });
});

describe('GoalsPage archive and delete', () => {
  it('archives a goal with a single click', async () => {
    let patch: unknown;
    const user = await openGoals(
      ...goalsHandlers(),
      http.patch(`${API_URL}/goals/${goal.id}`, async ({ request }) => {
        patch = await request.json();
        return HttpResponse.json({ ...goal, isArchived: true });
      }),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'Archive Read for 20 minutes' }));

    await waitFor(() => {
      expect(patch).toEqual({ isArchived: true });
    });
    expect(toast.success).toHaveBeenCalledWith('Goal archived');
  });

  it('unarchives an archived goal and blocks its check-in', async () => {
    const archived = makeGoal({ isArchived: true });
    let patch: unknown;
    const user = await openGoals(
      ...goalsHandlers([archived]),
      http.patch(`${API_URL}/goals/${archived.id}`, async ({ request }) => {
        patch = await request.json();
        return HttpResponse.json({ ...archived, isArchived: false });
      }),
    );
    await screen.findByText('Read for 20 minutes');

    expect(screen.getByText('Archived', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check in today' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Unarchive Read for 20 minutes' }));

    await waitFor(() => {
      expect(patch).toEqual({ isArchived: false });
    });
    expect(toast.success).toHaveBeenCalledWith('Goal unarchived');
  });

  it('asks for confirmation and only then deletes the goal', async () => {
    let deleted = false;
    const user = await openGoals(
      ...goalsHandlers(),
      http.delete(`${API_URL}/goals/${goal.id}`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await screen.findByText('Read for 20 minutes');

    await user.click(screen.getByRole('button', { name: 'Delete Read for 20 minutes' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete goal' });
    expect(dialog).toHaveTextContent('Read for 20 minutes');
    // The safe choice has focus, so a stray Enter does not delete anything.
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(deleted).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Delete Read for 20 minutes' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Delete goal' })).getByRole('button', {
        name: 'Delete goal',
      }),
    );

    await waitFor(() => {
      expect(deleted).toBe(true);
    });
    expect(toast.success).toHaveBeenCalledWith('Goal deleted');
  });
});

describe('GoalsPage check-ins', () => {
  it('shows the check-in right away and keeps it once the server confirms', async () => {
    const saved = makeCheckIn({ id: 'server-1', date: today });
    let stored = [makeCheckIn({ date: '2026-12-01' })];
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const user = await openGoals(
      http.get(`${API_URL}/goals`, () => HttpResponse.json([goal])),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json(stored)),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
      http.post(`${API_URL}/goals/${goal.id}/check-ins`, async () => {
        await gate;
        stored = [...stored, saved];
        return HttpResponse.json(saved, { status: 201 });
      }),
    );

    await user.click(await screen.findByRole('button', { name: 'Check in today' }));

    // The server has not answered yet, but the card already reads "Checked in".
    expect(
      await screen.findByRole('button', { name: "Undo today's check-in" }),
    ).toBeInTheDocument();

    release();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: "Undo today's check-in" })).toBeEnabled();
    });
  });

  it('undoes today’s check-in', async () => {
    let stored = [makeCheckIn({ id: 'c-today', date: today })];
    let removed = false;
    const user = await openGoals(
      http.get(`${API_URL}/goals`, () => HttpResponse.json([goal])),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json(stored)),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
      http.delete(`${API_URL}/goals/${goal.id}/check-ins/${today}`, () => {
        removed = true;
        stored = [];
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await user.click(await screen.findByRole('button', { name: "Undo today's check-in" }));

    expect(await screen.findByRole('button', { name: 'Check in today' })).toBeInTheDocument();
    expect(removed).toBe(true);
  });

  it('rolls back and explains a duplicate check-in (409)', async () => {
    const user = await openGoals(
      ...goalsHandlers(),
      http.post(`${API_URL}/goals/${goal.id}/check-ins`, () =>
        apiError(409, `A check-in already exists for ${today}`),
      ),
    );

    await user.click(await screen.findByRole('button', { name: 'Check in today' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(`A check-in already exists for ${today}`, {
        description: 'Your check-in was not saved.',
      });
    });
    expect(await screen.findByRole('button', { name: 'Check in today' })).toBeInTheDocument();
  });

  it('rolls back when the network fails', async () => {
    const user = await openGoals(
      ...goalsHandlers(),
      http.post(`${API_URL}/goals/${goal.id}/check-ins`, () => HttpResponse.error()),
    );

    await user.click(await screen.findByRole('button', { name: 'Check in today' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
    expect(await screen.findByRole('button', { name: 'Check in today' })).toBeInTheDocument();
  });
});
