import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthNav } from './MonthNav';

describe('MonthNav', () => {
  it('names the month and moves one month at a time', async () => {
    const onChange = vi.fn();
    render(<MonthNav month="2026-12" min="2026-10" max="2027-01" onChange={onChange} />);

    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));

    expect(onChange).toHaveBeenNthCalledWith(1, '2026-11');
    expect(onChange).toHaveBeenNthCalledWith(2, '2027-01');
  });

  it('disables the buttons at both ends', () => {
    const { rerender } = render(
      <MonthNav month="2026-10" min="2026-10" max="2026-12" onChange={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeEnabled();

    rerender(<MonthNav month="2026-12" min="2026-10" max="2026-12" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  });
});
