import { useEffect, useRef, type RefObject } from 'react';

/**
 * Keeps a native `<dialog>` in sync with `open`. A modal dialog traps focus, closes on
 * Escape, makes the rest of the page inert and returns focus to the opener when it closes.
 */
export function useModalDialog(open: boolean): RefObject<HTMLDialogElement | null> {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return ref;
}
