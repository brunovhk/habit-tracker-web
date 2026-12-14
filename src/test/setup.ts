import '@testing-library/jest-dom/vitest';
// `TZDate` extends the global `Date`. Pages load lazily, so without this it could be first
// imported after a test fakes `Date` and would extend the fake. Load it up front.
import '@date-fns/tz';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import { configure } from '@testing-library/react';
import { clearAccessToken } from '@/core/auth/token-store';
import { server } from './server';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  cleanup();
  clearAccessToken();
  onlineManager.setOnline(true);
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

// jsdom does not implement the modal methods of <dialog>.
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    }
  };
}

// jsdom has no ResizeObserver, which Recharts' ResponsiveContainer needs.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
}

// Pages and charts are lazy chunks; the first dynamic import in jsdom can take over a second.
configure({ asyncUtilTimeout: 5000 });
