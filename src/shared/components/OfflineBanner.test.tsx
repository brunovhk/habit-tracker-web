import { onlineManager } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { OfflineBanner } from './OfflineBanner';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));

describe('OfflineBanner', () => {
  it('stays quiet while online, but keeps its live region mounted', () => {
    render(<OfflineBanner />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('announces that the user is offline and that changes will be sent later', () => {
    render(<OfflineBanner />);

    act(() => {
      onlineManager.setOnline(false);
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'You are offline. Your changes will be sent when you reconnect.',
    );
  });

  it('hides the message and says "Back online" once the connection returns', () => {
    render(<OfflineBanner />);
    act(() => {
      onlineManager.setOnline(false);
    });

    act(() => {
      onlineManager.setOnline(true);
    });

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('Back online');
  });
});
