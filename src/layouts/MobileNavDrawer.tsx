import { Brand } from '@/shared/components/Brand';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useModalDialog } from '@/shared/hooks/useModalDialog';

const DESKTOP_QUERY = '(min-width: 768px)';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  /** The navigation links. */
  children: ReactNode;
  /** Pinned to the bottom, e.g. the signed-in user. */
  footer: ReactNode;
}

/**
 * The navigation on small screens: a drawer built on a native modal `<dialog>`, so it traps
 * focus, closes on Escape or a click on the backdrop, and hands focus back to the menu button.
 */
export function MobileNavDrawer({ open, onClose, children, footer }: MobileNavDrawerProps) {
  const ref = useModalDialog(open);

  // The drawer has no place on a wide screen: close it if the window grows while it is open.
  useEffect(() => {
    if (!open || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        onClose();
      }
    };
    query.addEventListener('change', handleChange);
    return () => {
      query.removeEventListener('change', handleChange);
    };
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      id="mobile-nav"
      aria-label="Navigation"
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop targets the dialog element itself.
        if (event.target === ref.current) {
          ref.current.close();
        }
      }}
      className="drawer fixed inset-y-0 left-0 m-0 h-full max-h-none w-72 max-w-[85vw] border-r border-slate-200/80 bg-white p-0 shadow-raised backdrop:bg-slate-900/50"
    >
      {open && (
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <Brand />
              <button
                type="button"
                aria-label="Close menu"
                onClick={onClose}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {children}
          </div>
          {footer}
        </div>
      )}
    </dialog>
  );
}
