import '@testing-library/jest-dom';
import { beforeEach } from 'vitest';

// Ensure portal roots exist for Modal and Toast portals
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  if (!document.getElementById('modal-root')) {
    const modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.appendChild(modalRoot);
  }
  if (!document.getElementById('toast-root')) {
    const toastRoot = document.createElement('div');
    toastRoot.id = 'toast-root';
    document.body.appendChild(toastRoot);
  }
});

// Mock matchMedia for ThemeProvider in jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

window.scrollTo = () => {};
