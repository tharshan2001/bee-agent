/** Loaded only in the browser: everything here may use the window, storage and history. */
import './pwa';
import Root from './Root';
import { useAuth } from './stores/auth';

// The keyboard covers the page on iPhones without resizing it, so follow what can actually be seen.
const viewport = window.visualViewport;
const fit = () => {
  if (!viewport) return;
  document.documentElement.style.setProperty('--app-height', `${viewport.height}px`);
  window.scrollTo(0, 0);
};
viewport?.addEventListener('resize', fit);
fit();

// Without this, iPhones show no pressed state on touch.
document.addEventListener('touchstart', () => {}, { passive: true });

// Answers at once for a visitor, so the shop is not replaced by the splash while nothing is being waited for.
useAuth.getState().start();

export default Root;
