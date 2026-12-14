/** A small screen stack on top of the browser's history, so Back always does what the phone expects. */
import { create } from 'zustand';
import type { Product } from '../lib/data';

export type Tab = 'shop' | 'cart' | 'orders' | 'earnings' | 'profile';
export interface Rect { x: number; y: number; w: number }

export interface Routes {
  product: { product: Product; from?: Rect };
  /** A product opened from a shared link: only its id is known. */
  item: { id: string };
  /** A visitor has no tabs: their cart opens over the shop. */
  cart: undefined;
  customers: { picking: boolean };
  newCustomer: { picking: boolean };
  review: undefined;
  placed: { id: string; number: string; customer: string };
  order: { id: string };
  payouts: undefined;
  alerts: undefined;
  password: undefined;
  /** The public shop: a visitor's way to an order, and a customer's pages. */
  details: undefined;
  /** `checkout`: the number is being checked on the way to an order, which carries on after it. */
  code: { phone: string; checkout?: boolean };
  signin: undefined;
  agentSignIn: undefined;
  address: undefined;
}
export type Name = keyof Routes;
export type Route = { [N in Name]: { name: N; params: Routes[N] } }[Name];
export interface Entry { key: number; idx: number; route: Route; leaving?: boolean; animate: boolean }
interface State { idx: number; tab: Tab; route?: Route }

const TAB_PATHS: Record<Tab, string> = { shop: '/', cart: '/cart', orders: '/orders', earnings: '/earnings', profile: '/profile' };
const pathOf = (route: Route) => (route.name === 'order' ? `/order/${route.params.id}`
  : route.name === 'product' ? `/product/${route.params.product.id}`
    : route.name === 'item' ? `/product/${route.params.id}`
      : route.name === 'agentSignIn' ? '/agent' : `/${route.name}`);

let nextKey = 1;
const entry = (idx: number, route: Route, animate = true): Entry => ({ key: nextKey++, idx, route, animate });

/** Where the app was opened: the same screen after a reload, or a shared link. */
function initial(): { tab: Tab; stack: Entry[] } {
  const saved = history.state as State | null;
  if (saved && typeof saved.idx === 'number') {
    return { tab: saved.tab, stack: saved.route ? [entry(saved.idx, saved.route, false)] : [] };
  }
  const path = location.pathname;
  const tab = (Object.keys(TAB_PATHS) as Tab[]).find((t) => TAB_PATHS[t] === path) ?? 'shop';
  const order = /^\/order\/([\w-]+)$/.exec(path)?.[1];
  const item = /^\/product\/([\w-]+)$/.exec(path)?.[1];
  const route: Route | undefined = order ? { name: 'order', params: { id: order } }
    : item ? { name: 'item', params: { id: item } }
    : path === '/agent' ? { name: 'agentSignIn', params: undefined }
      : ['/alerts', '/payouts', '/signin'].includes(path)
        ? { name: path.slice(1) as 'alerts', params: undefined } : undefined;
  history.replaceState({ idx: 0, tab, route } satisfies State, '', path);
  return { tab, stack: route ? [entry(0, route, false)] : [] };
}

history.scrollRestoration = 'manual';

export const useNav = create<{ tab: Tab; stack: Entry[] }>(() => initial());

const current = () => history.state as State;

export function push<N extends Name>(name: N, ...[params]: Routes[N] extends undefined ? [] : [Routes[N]]) {
  const route = { name, params } as Route;
  const idx = current().idx + 1;
  history.pushState({ idx, tab: useNav.getState().tab, route } satisfies State, '', pathOf(route));
  useNav.setState((s) => ({ stack: [...s.stack, entry(idx, route)] }));
}

/** Swaps the top screen for another without adding to history. */
export function replace<N extends Name>(name: N, ...[params]: Routes[N] extends undefined ? [] : [Routes[N]]) {
  const route = { name, params } as Route;
  const { idx } = current();
  history.replaceState({ idx, tab: useNav.getState().tab, route } satisfies State, '', pathOf(route));
  useNav.setState((s) => ({ stack: [...s.stack.filter((e) => e.idx < idx), entry(idx, route)] }));
}

let asked = false;
let after: (() => void) | null = null;

export function back() {
  asked = true;
  if (current().idx > 0) history.back();
  else {
    // Opened straight on this screen: there is nothing behind it but the tabs.
    const { tab } = useNav.getState();
    history.replaceState({ idx: 0, tab } satisfies State, '', TAB_PATHS[tab]);
    leave(-1);
  }
}

export function setTab(tab: Tab) {
  history.replaceState({ idx: 0, tab } satisfies State, '', TAB_PATHS[tab]);
  useNav.setState({ tab });
}

/** Back to the tabs, then carries on. */
export function popToTabs(then?: () => void) {
  const { idx, route } = current();
  if (idx === 0) {
    if (route) back();
    then?.();
    return;
  }
  asked = true;
  after = then ?? null;
  history.go(-idx);
}

function leave(idx: number, animate = true) {
  useNav.setState((s) => {
    const top = Math.max(...s.stack.filter((e) => !e.leaving).map((e) => e.idx));
    return {
      // Only the screen on top is seen going; any under it are simply gone.
      stack: s.stack.flatMap((e) => (e.leaving || e.idx <= idx ? [e]
        : e.idx === top && animate ? [{ ...e, leaving: true }] : [])),
    };
  });
}

export const drop = (key: number) => useNav.setState((s) => ({ stack: s.stack.filter((e) => e.key !== key) }));

/** Set by the app for browsers that already animate their own swipe back. */
export const gesture = { animatesItself: false };

window.addEventListener('popstate', () => {
  const state = current();
  if (!state) return;
  const animate = asked || !gesture.animatesItself;
  asked = false;
  leave(state.route ? state.idx : -1, animate);
  const { stack } = useNav.getState();
  // Forward, or back onto a screen from before a reload.
  if (state.route && !stack.some((e) => e.idx === state.idx && !e.leaving)) {
    useNav.setState({ stack: [...stack, entry(state.idx, state.route, false)].sort((a, b) => a.idx - b.idx) });
  }
  useNav.setState({ tab: state.tab });
  after?.();
  after = null;
});

/** Start over on the shop, e.g. after signing out. */
export function resetNav() {
  history.replaceState({ idx: 0, tab: 'shop' } satisfies State, '', '/');
  useNav.setState({ tab: 'shop', stack: [] });
}
