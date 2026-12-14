import { render, screen } from '@testing-library/react';
import { Flame } from 'lucide-react';
import { StatTile } from './StatTile';

describe('StatTile', () => {
  it('shows a labelled value with its hint', () => {
    render(<StatTile label="Current streak" value="5" hint="days in a row" icon={Flame} />);

    expect(screen.getByRole('group', { name: 'Current streak' })).toHaveTextContent('5');
    expect(screen.getByText('days in a row')).toBeInTheDocument();
  });

  it('works without a hint', () => {
    render(<StatTile label="Total check-ins" value="42" icon={Flame} />);

    expect(screen.getByRole('group', { name: 'Total check-ins' })).toHaveTextContent('42');
  });
});
