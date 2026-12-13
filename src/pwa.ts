/** Installing to the home screen, and the service worker that lets the app open offline. */
import { useSyncExternalStore } from 'react';
import { isIOS, isStandalone } from './lib/util';

interface InstallEvent extends Event { prompt: () => Promise<void> }

let offer: InstallEvent | null = null;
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

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
