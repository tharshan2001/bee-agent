import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import './styles.css';
import './pwa';
import App from './App';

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

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
