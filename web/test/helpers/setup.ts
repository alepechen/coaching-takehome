import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Node 25+ has its own `localStorage` global (empty without --localstorage-file),
// and Vitest doesn't replace it with jsdom's, so point it at jsdom's here.
// On older Node versions this sets jsdom's storage to itself.
const { jsdom } = globalThis as { jsdom?: { window: Window } };
if (jsdom) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: jsdom.window.localStorage,
    configurable: true,
    writable: true,
  });
}

// Vitest globals are off, so Testing Library can't register its own cleanup.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
