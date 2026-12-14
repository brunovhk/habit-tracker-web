import { render, screen, within } from '@testing-library/react';
import { cloneElement, type ReactElement } from 'react';
import { CompletionChart } from './CompletionChart';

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
  { id: 'g1', goal: 'Run', rate: 45.5 },
  { id: 'g2', goal: 'Read', rate: 80 },
];

describe('CompletionChart', () => {
  it('ranks goals from the highest completion rate to the lowest', () => {
    render(<CompletionChart data={data} />);

    const table = screen.getByRole('table', { name: /completion rate per goal/i });
    const goals = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getByRole('rowheader').textContent);
    expect(goals).toEqual(['Read', 'Run']);
  });

  it('labels the 0 to 100 percent axis and the goals', () => {
    render(<CompletionChart data={data} />);

    expect(screen.getByRole('img', { name: /completion rate of each goal/i })).toBeVisible();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Read', { selector: 'tspan' })).toBeInTheDocument();
  });
});
