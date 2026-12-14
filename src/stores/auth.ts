import { create } from 'zustand';
import api, { isSessionRejected, onSessionExpired, refresh, setToken, type Session } from '../lib/api';
import { store } from '../lib/util';
import { disablePush } from '../lib/push';

/** Who was signed in, so the app can open without a connection. No token is kept here. */
interface Saved { userId: string; mustChangePassword: boolean }
const KEY = 'ebee-agent';

interface Auth {
  status: 'loading' | 'out' | 'in';
  userId: string | null;
  mustChangePassword: boolean;
  start: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  passwordChanged: () => void;
}

export const useAuth = create<Auth>((set, get) => {
  const out = () => {
    setToken(null);
    store.remove(KEY);
    set({ status: 'out', userId: null, mustChangePassword: false });
  };
  const signIn = (session: Session) => {
    const saved = { userId: session.userId!, mustChangePassword: session.mustChangePassword ?? false };
    store.set(KEY, saved);
    set({ status: 'in', ...saved });
  };
  onSessionExpired(out);

  return {
    status: 'loading',
    userId: null,
    mustChangePassword: false,

    async start() {
      const saved = store.get<Saved>(KEY);
      if (!saved) return out();
      try {
        const session = await refresh();
        if (session.role !== 'AGENT' || !session.userId) return out();
        signIn(session);
      } catch (err) {
        // Offline or server down: stay signed in; the next request tries the cookie again.
        if (isSessionRejected(err)) out();
        else set({ status: 'in', ...saved });
      }
    },

    async login(email, password) {
      const res = await api.post('/auth/login', { email, password, role: 'AGENT' });
      const session = res.data?.data as Session;
      if (session?.role !== 'AGENT' || !session.userId) throw new Error('This app is for agents.');
      setToken(session.token);
      signIn(session);
    },

    async logout() {
      await disablePush();
      try { await api.post('/auth/logout'); } catch { /* signed out here either way */ }
      out();
    },

    passwordChanged() {
      set({ mustChangePassword: false });
      store.set(KEY, { userId: get().userId, mustChangePassword: false });
    },
  };
});
