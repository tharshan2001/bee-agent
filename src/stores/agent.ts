import { create } from 'zustand';
import { fetchProduct, fetchUnread, type Cart, type Customer, type Product } from '../lib/data';
import { priceOf, stockOf } from '../lib/format';
import { store } from '../lib/util';

type Basket = Record<string, { product: Product; qty: number }>;

interface Agent {
  basket: Basket;
  /** The products in the cart, their quantities, and what they come to. */
  products: Product[];
  cart: Cart;
  count: number;
  total: number;
  /** Goes up when stock has changed and the shop should load again. */
  version: number;
  customer: Customer | null;
  unread: number;
  /** `staff` also follows the alerts, which a visitor to the shop has none of. */
  open: (userId: string, staff?: boolean) => void;
  setQty: (product: Product, qty: number) => void;
  setCustomer: (customer: Customer | null) => void;
  clearCart: () => void;
  reload: () => void;
  refreshCart: () => Promise<void>;
  refreshUnread: () => void;
}

const derive = (basket: Basket) => {
  const lines = Object.values(basket);
  return {
    basket,
    products: lines.map((l) => l.product),
    cart: Object.fromEntries(lines.map((l) => [l.product.id, l.qty])),
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((n, l) => n + l.qty * priceOf(l.product), 0),
  };
};

// Per account, so another agent signing in on this phone starts empty.
let key = 'agent-basket';

/** The order being put together, shared by the agent's screens. */
export const useAgent = create<Agent>((set, get) => {
  const save = (basket: Basket) => {
    store.set(key, basket);
    set(derive(basket));
  };

  return {
    ...derive({}),
    version: 0,
    customer: null,
    unread: 0,

    open(userId, staff = true) {
      key = `agent-basket-${userId}`;
      set({ ...derive(store.get<Basket>(key) ?? {}), customer: null, unread: 0 });
      get().refreshCart();
      if (staff) get().refreshUnread();
    },

    setQty(product, qty) {
      const next = { ...get().basket };
      const most = stockOf(product);
      const wanted = most === undefined ? qty : Math.min(qty, most);
      if (wanted > 0) next[product.id] = { product, qty: wanted };
      else delete next[product.id];
      save(next);
    },

    setCustomer: (customer) => set({ customer }),

    clearCart() {
      set({ customer: null });
      save({});
    },

    reload() {
      set((s) => ({ version: s.version + 1 }));
      get().refreshCart();
    },

    /** Brings prices and stock in the cart up to date, and drops what the office has withdrawn. */
    async refreshCart() {
      const found = await Promise.all(Object.keys(get().basket).map((id) => fetchProduct(id)
        .then((p) => [id, p.isActive === false || p.notForSelling ? null : p] as const)
        .catch((err) => (err?.response?.status === 404 ? [id, null] as const : undefined))));
      const next = { ...get().basket };
      for (const entry of found) {
        if (!entry || !next[entry[0]]) continue;
        const [id, product] = entry;
        if (product) next[id] = { ...next[id], product };
        else delete next[id];
      }
      save(next);
    },

    refreshUnread() {
      fetchUnread().then((unread) => set({ unread })).catch(() => {});
    },
  };
});
