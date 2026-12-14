import { create } from 'zustand';
import type { AxiosError } from 'axios';
import { fetchShopMe, signOutCustomer, type Me } from '../lib/shop';
import { disablePush } from '../lib/push';
import { store } from '../lib/util';

/** Only that someone signed in here, so visitors who never have are not asked about. */
const KEY = 'ebee-customer';

interface Customer {
  me: Me | null;
  load: () => Promise<void>;
  signedIn: (me: Me) => void;
  signOut: () => Promise<void>;
  /** The server no longer knows the cookie. */
  forget: () => void;
}

export const useCustomer = create<Customer>((set, get) => ({
  me: store.get<Me>(KEY),

  async load() {
    if (!get().me) return;
    try {
      get().signedIn(await fetchShopMe());
    } catch (err) {
      // Offline: stay as we were. Refused: signed out.
      if ((err as AxiosError).response?.status === 401) get().forget();
    }
  },

  signedIn(me) {
    store.set(KEY, me);
    set({ me });
  },

  async signOut() {
    await disablePush();
    try { await signOutCustomer(); } catch { /* signed out here either way */ }
    get().forget();
  },

  forget() {
    store.remove(KEY);
    set({ me: null });
  },
}));
