import { render, screen, within } from '@testing-library/react';
import { cloneElement, type ReactElement } from 'react';
import { StreakChart } from './StreakChart';

// jsdom has no layout, so Recharts would draw nothing: give the chart a fixed size instead.
vi.mock('recharts', async (importOriginal) => {
  const recharts = await importOriginal<Record<string, unknown>>();
  return {
    ...recharts,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width?: number; height?: number }>;
    }) => cloneElement(children, { width: 600, height: 300 }),
  };
});

const data = [
  { id: 'g1', goal: 'Read for 20 minutes every single day', current: 4, longest: 9 },
  { id: 'g2', goal: 'Run', current: 0, longest: 2 },
];

describe('StreakChart', () => {
  it('describes the chart and repeats every number in a table for screen readers', () => {
    render(<StreakChart data={data} />);

    expect(
      screen.getByRole('img', { name: /current and longest streak of each goal/i }),
    ).toBeVisible();
    const table = screen.getByRole('table', { name: /current and longest streak per goal/i });
    const row = within(table).getByRole('row', { name: /Run/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['0', '2']);
  });

  it('names both series in the legend and shortens long goal names on the axis', () => {
    render(<StreakChart data={data} />);

    expect(screen.getByText('Current streak', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('Longest streak', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getAllByText('Read for 20 minutes e…').length).toBeGreaterThan(0);
  });

  it('shortens goal names more on a narrow screen', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );

    render(<StreakChart data={data} />);

    expect(screen.getAllByText('Read for 20 …').length).toBeGreaterThan(0);
    expect(screen.queryByText('Read for 20 minutes e…')).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
