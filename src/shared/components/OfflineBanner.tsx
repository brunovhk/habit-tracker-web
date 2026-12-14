import { WifiOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useOnlineStatus } from '@/core/network/useOnlineStatus';

/**
 * Tells people when the connection drops. The live region is always mounted so that the
 * message is announced when it appears. Changes made offline are not lost: TanStack Query
 * pauses them and sends them once the connection is back.
 */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      toast.success('Back online');
    }
  }, [online]);

  return (
    <div role="status" aria-live="polite">
      {!online && (
        <div className="flex items-start gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900">
          <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>You are offline. Your changes will be sent when you reconnect.</p>
        </div>
      )}
    </div>
  );
}
