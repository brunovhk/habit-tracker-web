import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('renders its content only while open', () => {
    const { rerender } = render(
      <Dialog open={false} onClose={() => undefined} title="Rename">
        <p>Body</p>
      </Dialog>,
    );
    expect(screen.queryByText('Body')).not.toBeInTheDocument();

    rerender(
      <Dialog open onClose={() => undefined} title="Rename">
        <p>Body</p>
      </Dialog>,
    );

    expect(screen.getByRole('dialog', { name: 'Rename' })).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('closes from the close button', async () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Rename">
        <p>Body</p>
      </Dialog>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('closes when the backdrop is clicked, but not when the content is', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Rename">
        <p>Body</p>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Body'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalled();
  });

  it('reports a native close (Escape) to the parent', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Rename">
        <p>Body</p>
      </Dialog>,
    );

    fireEvent(screen.getByRole('dialog'), new Event('close'));

    expect(onClose).toHaveBeenCalled();
  });
});
