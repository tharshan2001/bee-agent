import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { HiBuildingStorefront, HiDocumentText, HiOutlineBuildingStorefront, HiOutlineCheckCircle, HiOutlineDocumentText, HiOutlineExclamationCircle, HiOutlineInformationCircle, HiOutlineShoppingCart, HiOutlineUser, HiOutlineWallet, HiShoppingCart, HiUser, HiWallet } from 'react-icons/hi2';
import type { IconType } from 'react-icons';
import { useAuth } from './stores/auth';
import { useAgent } from './stores/agent';
import { useCustomer } from './stores/customer';
import { store } from './lib/util';
import { refreshPush, SHOP_DEVICE } from './lib/push';
import api, { getToken } from './lib/api';
import { changed, listen } from './lib/live';
import { hideToast, useToasts } from './stores/toast';
import { back, popToTabs, push, resetNav, setTab, useNav, type Entry, type Route, type Tab } from './nav/nav';
import Layer from './nav/layer';
import { FocusContext, slides } from './nav/context';
import Logo from './ui/Logo';
import Prompts from './ui/Prompts';
import { CartScreen, ProductScreen, SharedProduct, Shop } from './screens/shop';

// The shop is all a visitor needs at first. The other screens come when the phone is idle, or when asked for.
const loads = {
  checkout: () => import('./screens/checkout'),
  orders: () => import('./screens/orders'),
  account: () => import('./screens/account'),
  auth: () => import('./screens/auth'),
  store: () => import('./screens/store'),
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
const ChangeAddress = later(loads.store, 'ChangeAddress');
const CustomerProfile = later(loads.store, 'CustomerProfile');
const CustomerSignIn = later(loads.store, 'CustomerSignIn');
const DeliveryDetails = later(loads.store, 'DeliveryDetails');
const EnterCode = later(loads.store, 'EnterCode');
const GuestPlaced = later(loads.store, 'GuestPlaced');
const MyOrder = later(loads.store, 'MyOrder');
const MyOrders = later(loads.store, 'MyOrders');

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
/** A visitor has the shop alone, with no menu bar; a signed-in customer also their cart, orders and details. */
const GUEST_TABS: TabItem[] = [SHOP];
const CUSTOMER_TABS: TabItem[] = [
  SHOP,
  CART,
  { key: 'orders', label: 'My orders', on: HiDocumentText, off: HiOutlineDocumentText, screen: MyOrders },
  { key: 'profile', label: 'Profile', on: HiUser, off: HiOutlineUser, screen: CustomerProfile },
];

/** An address that belongs to the other side of the app, opened or left over: step back off it. */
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

function shopScreen(route: Route): ReactNode {
  switch (route.name) {
    case 'product': return <ProductScreen {...route.params} />;
    case 'item': return <SharedProduct {...route.params} />;
    case 'cart': return <CartScreen stacked />;
    case 'details': return <DeliveryDetails />;
    case 'code': return <EnterCode {...route.params} />;
    case 'placed': return <GuestPlaced {...route.params} />;
    case 'order': return <MyOrder {...route.params} />;
    case 'signin': return <CustomerSignIn />;
    case 'agentSignIn': return <Login />;
    case 'address': return <ChangeAddress />;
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
      {items.length > 1 && <TabBar items={items} tab={tab} />}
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

/** What each side shows the live channel. Asking for the agent's record first renews an old token. */
const agentPass = async () => {
  await api.get('/agents/me');
  return { Authorization: `Bearer ${getToken()}` };
};
const customerPass = async () => {
  try {
    return { 'Shop-Ticket': (await api.post('/shop/live-ticket')).data.data as string };
  } catch (err) {
    if ((err as { response?: { status?: number } }).response?.status === 401) useCustomer.getState().forget();
    throw err;
  }
};

/** Set once an agent has been signed in here: signed out, this phone opens on their sign-in. */
const AGENT_PHONE = 'ebee-agent-phone';

function Agent({ userId }: { userId: string }) {
  useEffect(() => {
    store.set(AGENT_PHONE, true);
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

/** The public shop, for visitors and signed-in customers. */
function Store() {
  const signedIn = useCustomer((s) => !!s.me);

  // Without tabs, a cart address or a cart left open is the screen over the shop.
  useEffect(() => {
    if (!signedIn && useNav.getState().tab === 'cart') { setTab('shop'); push('cart'); }
  }, [signedIn]);

  // A customer's orders: live on screen, pushed to this phone, and opened when a message is tapped.
  useEffect(() => {
    if (!signedIn) return;
    refreshPush(SHOP_DEVICE);
    const unlisten = listen(customerPass, ['/user/queue/orders'], changed);
    const told = ({ data }: MessageEvent) => {
      const order = data?.type === 'open' && /^\/order\/([\w-]+)$/.exec(data.url)?.[1];
      if (order) push('order', { id: order });
    };
    navigator.serviceWorker?.addEventListener('message', told);
    navigator.serviceWorker?.startMessages();
    return () => {
      navigator.serviceWorker?.removeEventListener('message', told);
      unlisten();
    };
  }, [signedIn]);

  useEffect(() => {
    const cart = useAgent.getState();
    cart.open('shop', false);
    useCustomer.getState().load();
    // Only over the shop itself: a shared link or an open screen stays, and Back leads to the shop.
    const { stack, tab } = useNav.getState();
    if (store.get(AGENT_PHONE) && !useCustomer.getState().me && tab === 'shop' && stack.length === 0) push('agentSignIn');
    const seen = () => { if (document.visibilityState === 'visible') cart.refreshCart(); };
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, []);

  return <Stack items={signedIn ? CUSTOMER_TABS : GUEST_TABS} screenFor={shopScreen} />;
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

// Signing in or out as an agent starts on the shop, not where the other side left off.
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
        : status === 'out' ? <Store />
          : mustChangePassword ? <Suspense fallback={blank}><Password first /></Suspense>
            : <Agent key={userId} userId={userId!} />}
      {status !== 'loading' && !mustChangePassword && <Prompts />}
      <Toasts />
    </>
  );
}
