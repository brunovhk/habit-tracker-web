import { onlineManager } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { useOnlineStatus } from './useOnlineStatus';

function Probe() {
  return <p>{useOnlineStatus() ? 'online' : 'offline'}</p>;
}

describe('useOnlineStatus', () => {
  it('follows the online manager the data layer uses', () => {
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);

    act(() => {
      onlineManager.setOnline(false);
    });
    expect(result.current).toBe(false);

    act(() => {
      onlineManager.setOnline(true);
    });
    expect(result.current).toBe(true);
  });

  it('assumes online when rendered on a server, where there is no connection to read', () => {
    onlineManager.setOnline(false);

    expect(renderToString(<Probe />)).toContain('online');
  });
});
