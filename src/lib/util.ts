export const store = {
  get<T>(key: string): T | null {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T; } catch { return null; }
  },
  set(key: string, value: unknown) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  },
  remove(key: string) { localStorage.removeItem(key); },
};

/** Only at moments that matter: an order placed, a sign-in, a mistake. iPhones ignore it. */
export const haptics = {
  confirm: () => { navigator.vibrate?.(18); },
  error: () => { navigator.vibrate?.([30, 60, 30]); },
};

export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches
  || (navigator as { standalone?: boolean }).standalone === true;
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The server's words for what went wrong, or ours. */
export const messageOf = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;
