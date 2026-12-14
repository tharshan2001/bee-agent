import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { HiBuildingStorefront, HiDocumentText, HiOutlineBuildingStorefront, HiOutlineCheckCircle, HiOutlineDocumentText, HiOutlineExclamationCircle, HiOutlineInformationCircle, HiOutlineShoppingCart, HiOutlineUser, HiOutlineWallet, HiShoppingCart, HiUser, HiWallet } from 'react-icons/hi2';
import type { IconType } from 'react-icons';
import { useAuth } from './stores/auth';
import { useAgent } from './stores/agent';
import { refreshPush } from './lib/push';
import api, { getToken } from './lib/api';
import { changed, listen } from './lib/live';
import { hideToast, useToasts } from './stores/toast';
import { back, popToTabs, push, resetNav, setTab, useNav, type Entry, type Route, type Tab } from './nav/nav';
import Layer from './nav/layer';
import { FocusContext, slides } from './nav/context';
import Logo from './ui/Logo';
import Prompts from './ui/Prompts';
import { CartScreen, ProductScreen, SharedProduct, Shop } from './screens/shop';

// Signing in and the shop are all that is needed at first. The other screens come when the phone is idle, or when asked for.
const loads = {
  checkout: () => import('./screens/checkout'),
  orders: () => import('./screens/orders'),
  account: () => import('./screens/account'),
  auth: () => import('./screens/auth'),
};
function later<M, N extends keyof M>(load: () => Promise<M>, name: N) {
  return lazy(async () => ({ default: (await load())[name] as ComponentType<object> })) as unknown as M[N];
}
const Customers = later(loads.checkout, 'Customers');
const NewCustomer = later(loads.checkout, 'NewCustomer');
const Placed = later(loads.checkout, 'Placed');
const Review = later(loads.checkout, 'Review');
const OrderScreen = later(loads.orders, 'OrderScreen');
const Orders = later(loads.orders, 'Orders');
const Alerts = later(loads.account, 'Alerts');
const Earnings = later(loads.account, 'Earnings');
const Payouts = later(loads.account, 'Payouts');
const Profile = later(loads.account, 'Profile');
const Login = later(loads.auth, 'Login');
const Password = later(loads.auth, 'Password');

const blank = <div className="screen" />;

interface TabItem { key: Tab; label: string; on: IconType; off: IconType; screen: () => ReactNode }

const SHOP: TabItem = { key: 'shop', label: 'Shop', on: HiBuildingStorefront, off: HiOutlineBuildingStorefront, screen: Shop };
const CART: TabItem = { key: 'cart', label: 'Cart', on: HiShoppingCart, off: HiOutlineShoppingCart, screen: CartScreen };
const AGENT_TABS: TabItem[] = [
  SHOP,
  CART,
  { key: 'orders', label: 'Orders', on: HiDocumentText, off: HiOutlineDocumentText, screen: Orders },
  { key: 'earnings', label: 'Earnings', on: HiWallet, off: HiOutlineWallet, screen: Earnings },
  { key: 'profile', label: 'Profile', on: HiUser, off: HiOutlineUser, screen: Profile },
];
/** A screen this app does not have, left over in the history: step back off it. */
function Gone() {
  useEffect(() => { back(); }, []);
  return null;
}

function agentScreen(route: Route): ReactNode {
  switch (route.name) {
    case 'product': return <ProductScreen {...route.params} />;
    case 'item': return <SharedProduct {...route.params} />;
    case 'customers': return <Customers {...route.params} />;
    case 'newCustomer': return <NewCustomer {...route.params} />;
    case 'review': return <Review />;
    case 'placed': return <Placed {...route.params} />;
    case 'order': return <OrderScreen {...route.params} />;
    case 'payouts': return <Payouts />;
    case 'alerts': return <Alerts />;
    case 'password': return <Password />;
    default: return <Gone />;
  }
}

/** A slim floating pill: the open tab is a yellow capsule with its name, the rest are plain icons. */
function TabBar({ items, tab }: { items: TabItem[]; tab: Tab }) {
  const count = useAgent((s) => s.count);
  return (
    <nav className="tabbar">
      <div role="tablist">
        {items.map(({ key, label, on: On, off: Off }) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            aria-label={key === 'cart' && count > 0 ? `${label}, ${count} ${count === 1 ? 'item' : 'items'}` : label}>
            {tab === key ? <On size={22} /> : <Off size={22} />}
            <span>{label}</span>
            {key === 'cart' && tab !== key && count > 0 && <i className="badge" aria-hidden="true">{count}</i>}
          </button>
        ))}
      </div>
    </nav>
  );
}

/** The tabs, each kept as it was left. */
function Tabs({ items, tab, focused, under, covered }: {
  items: TabItem[]; tab: Tab; focused: boolean; under: boolean; covered: boolean;
}) {
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  return (
    <div className={`layer tabs${under ? ' under' : ''}`} inert={covered}>
      <div className="panes">
        {items.filter((t) => t.key === tab || visited.includes(t.key)).map(({ key, screen: Pane }) => (
          <div key={key} className={`pane${key === tab ? ' on' : ''}`} inert={key !== tab}>
            <FocusContext.Provider value={focused && key === tab}><Suspense fallback={blank}><Pane /></Suspense></FocusContext.Provider>
          </div>
        ))}
      </div>
      <TabBar items={items} tab={tab} />
    </div>
  );
}

/** The tabs with the stack of screens over them. */
function Stack({ items, screenFor }: { items: TabItem[]; screenFor: (route: Route) => ReactNode }) {
  const chosen = useNav((s) => s.tab);
  const stack = useNav((s) => s.stack);
  const tab = items.some((t) => t.key === chosen) ? chosen : 'shop';

  const live = stack.filter((e) => !e.leaving);
  const top: Entry | undefined = live[live.length - 1];
  const above = (e?: Entry) => live[e ? live.indexOf(e) + 1 : 0];
  const shifted = (e?: Entry) => !!above(e) && slides(above(e));

  return (
    <>
      <Tabs items={items} tab={tab} focused={live.length === 0} under={shifted()} covered={live.length > 0} />
      {stack.map((entry) => (
        <Layer key={entry.key} entry={entry} under={!entry.leaving && shifted(entry)}>
          <FocusContext.Provider value={entry === top}>
            <div className="stacked" inert={!entry.leaving && entry !== top}><Suspense fallback={blank}>{screenFor(entry.route)}</Suspense></div>
          </FocusContext.Provider>
        </Layer>
      ))}
    </>
  );
}

/** What the live channel is shown. Asking for the agent's record first renews an old token. */
const agentPass = async () => {
  await api.get('/agents/me');
  return { Authorization: `Bearer ${getToken()}` };
};

function Agent({ userId }: { userId: string }) {
  useEffect(() => {
    const agent = useAgent.getState();
    agent.open(userId);
    refreshPush();
    // From the service worker: a message arrived, or one was tapped.
    const told = ({ data }: MessageEvent) => {
      if (data?.type === 'push') { agent.refreshUnread(); changed(); }
      if (data?.type !== 'open') return;
      const order = /^\/order\/([\w-]+)$/.exec(data.url)?.[1];
      if (order) push('order', { id: order });
      else push('alerts');
    };
    navigator.serviceWorker?.addEventListener('message', told);
    navigator.serviceWorker?.startMessages();
    const unlisten = listen(agentPass, ['/user/queue/alerts', '/user/queue/orders'],
      () => { agent.refreshUnread(); changed(); });
    const seen = () => {
      if (document.visibilityState !== 'visible') return;
      agent.refreshCart();
      agent.refreshUnread();
    };
    document.addEventListener('visibilitychange', seen);
    const poll = setInterval(() => { if (document.visibilityState === 'visible') agent.refreshUnread(); }, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', seen);
      navigator.serviceWorker?.removeEventListener('message', told);
      clearInterval(poll);
      unlisten();
    };
  }, [userId]);

  return <Stack items={AGENT_TABS} screenFor={agentScreen} />;
}

function Toasts() {
  const list = useToasts((s) => s.list);
  const ICON = { success: HiOutlineCheckCircle, error: HiOutlineExclamationCircle, info: HiOutlineInformationCircle };
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => {
        const Icon = ICON[t.type];
        return (
          <button key={t.id} className={`toast ${t.type}`} onClick={() => hideToast(t.id)}>
            <Icon size={22} />
            <span><strong>{t.title}</strong>{t.message && <span>{t.message}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

// Signing in or out starts on the shop, not where it was left.
useAuth.subscribe((now, before) => {
  if (before.status === 'in' && now.status === 'out') resetNav();
  if (before.status === 'out' && now.status === 'in') popToTabs(resetNav);
});

export default function App() {
  const { status, userId, mustChangePassword } = useAuth();
  useEffect(() => {
    const timer = setTimeout(() => Object.values(loads).forEach((load) => load().catch(() => {})), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {status === 'loading' ? <div className="splash"><Logo height={64} /></div>
        : status === 'out' ? <Suspense fallback={blank}><Login /></Suspense>
          : mustChangePassword ? <Suspense fallback={blank}><Password first /></Suspense>
            : <Agent key={userId} userId={userId!} />}
      {status === 'in' && !mustChangePassword && <Prompts />}
      <Toasts />
    </>
  );
}
