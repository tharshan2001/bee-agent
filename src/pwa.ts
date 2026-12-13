/** Installing to the home screen, and the service worker that lets the app open offline. */
import { useSyncExternalStore } from 'react';
import { isIOS, isStandalone } from './lib/util';

interface InstallEvent extends Event { prompt: () => Promise<void> }

// The browser may have made its offer before this loaded; the page kept it.
let offer: InstallEvent | null = (window as { installOffer?: InstallEvent }).installOffer ?? null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  offer = e as InstallEvent;
  changed();
});
window.addEventListener('appinstalled', () => { offer = null; changed(); });

export async function install() {
  await offer?.prompt();
  offer = null;
  changed();
}

/** 'prompt': the browser can install it. 'ios': the agent has to, from the Share menu. */
export function useInstall() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => (offer ? 'prompt' : isIOS && !isStandalone() ? 'ios' : null),
  );
}

if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  const register = () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
