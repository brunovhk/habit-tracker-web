import { useEffect, useRef, type RefObject } from 'react';

/**
 * Keeps a native `<dialog>` in sync with `open`. A modal dialog traps focus, closes on
 * Escape, makes the rest of the page inert and returns focus to the opener when it closes.
 * Mark one element inside with `data-autofocus` to choose where focus starts.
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
      // Start on the element that matters (a form's first field, the safe button of a
      // confirmation) instead of the first focusable one, which is the close button.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return ref;
}
