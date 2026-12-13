import { useEffect, useState, type ReactNode } from 'react';
import {
  IoAlertCircleOutline, IoCard, IoCardOutline, IoCheckmarkCircleOutline, IoInformationCircleOutline, IoPerson,
  IoPersonOutline, IoReceipt, IoReceiptOutline, IoStorefront, IoStorefrontOutline,
} from 'react-icons/io5';
import { useAuth } from './stores/auth';
import { useAgent } from './stores/agent';
import { hideToast, useToasts } from './stores/toast';
import { resetNav, setTab, useNav, type Entry, type Route, type Tab } from './nav/nav';
import Layer from './nav/layer';
import { FocusContext, slides } from './nav/context';
import Logo from './ui/Logo';
import { CartScreen, ProductScreen, Shop } from './screens/shop';
import { Customers, NewCustomer, Placed, Review } from './screens/checkout';
import { OrderScreen, Orders } from './screens/orders';
import { Alerts, Earnings, Payouts, Profile } from './screens/account';
import { Login, Password } from './screens/auth';

const TABS = [
  { key: 'shop', label: 'Shop', on: IoStorefront, off: IoStorefrontOutline, screen: Shop },
  { key: 'orders', label: 'Orders', on: IoReceipt, off: IoReceiptOutline, screen: Orders },
  { key: 'earnings', label: 'Earnings', on: IoCard, off: IoCardOutline, screen: Earnings },
  { key: 'profile', label: 'Profile', on: IoPerson, off: IoPersonOutline, screen: Profile },
] as const;

function screenFor(route: Route): ReactNode {
  switch (route.name) {
    case 'product': return <ProductScreen {...route.params} />;
    case 'cart': return <CartScreen />;
    case 'customers': return <Customers {...route.params} />;
    case 'newCustomer': return <NewCustomer {...route.params} />;
    case 'review': return <Review />;
    case 'placed': return <Placed {...route.params} />;
    case 'order': return <OrderScreen {...route.params} />;
    case 'payouts': return <Payouts />;
    case 'alerts': return <Alerts />;
    case 'password': return <Password />;
  }
}

/** A slim floating pill: the open tab is a yellow capsule with its name, the rest are plain icons. */
function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav className="tabbar">
      <div role="tablist">
        {TABS.map(({ key, label, on: On, off: Off }) => (
          <button key={key} role="tab" aria-selected={tab === key} aria-label={label} onClick={() => setTab(key)}>
            {tab === key ? <On size={22} /> : <Off size={22} />}
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

/** The four tabs, each kept as it was left. */
function Tabs({ tab, focused, under, covered }: { tab: Tab; focused: boolean; under: boolean; covered: boolean }) {
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  return (
    <div className={`layer tabs${under ? ' under' : ''}`} inert={covered}>
      <div className="panes">
        {TABS.filter((t) => visited.includes(t.key)).map(({ key, screen: Pane }) => (
          <div key={key} className={`pane${key === tab ? ' on' : ''}`} inert={key !== tab}>
            <FocusContext.Provider value={focused && key === tab}><Pane /></FocusContext.Provider>
          </div>
        ))}
      </div>
      <TabBar tab={tab} />
    </div>
  );
}

function Main({ userId }: { userId: string }) {
  const tab = useNav((s) => s.tab);
  const stack = useNav((s) => s.stack);

  useEffect(() => {
    const agent = useAgent.getState();
    agent.open(userId);
    const seen = () => {
      if (document.visibilityState !== 'visible') return;
      agent.refreshCart();
      agent.refreshUnread();
    };
    document.addEventListener('visibilitychange', seen);
    const poll = setInterval(() => { if (document.visibilityState === 'visible') agent.refreshUnread(); }, 60_000);
    return () => { document.removeEventListener('visibilitychange', seen); clearInterval(poll); };
  }, [userId]);

  const live = stack.filter((e) => !e.leaving);
  const top: Entry | undefined = live[live.length - 1];
  const above = (e?: Entry) => live[e ? live.indexOf(e) + 1 : 0];
  const shifted = (e?: Entry) => !!above(e) && slides(above(e));

  return (
    <>
      <Tabs tab={tab} focused={live.length === 0} under={shifted()} covered={live.length > 0} />
      {stack.map((entry) => (
        <Layer key={entry.key} entry={entry} under={!entry.leaving && shifted(entry)}>
          <FocusContext.Provider value={entry === top}>
            <div className="stacked" inert={!entry.leaving && entry !== top}>{screenFor(entry.route)}</div>
          </FocusContext.Provider>
        </Layer>
      ))}
    </>
  );
}

function Toasts() {
  const list = useToasts((s) => s.list);
  const ICON = { success: IoCheckmarkCircleOutline, error: IoAlertCircleOutline, info: IoInformationCircleOutline };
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

// The next person to sign in starts on the shop, not where this one left off.
useAuth.subscribe((now, before) => { if (before.status === 'in' && now.status === 'out') resetNav(); });

export default function App() {
  const { status, userId, mustChangePassword, start } = useAuth();
  useEffect(() => { start(); }, [start]);

  return (
    <>
      {status === 'loading' ? <div className="splash"><Logo height={64} /></div>
        : status === 'out' ? <Login />
          : mustChangePassword ? <Password first />
            : <Main key={userId} userId={userId!} />}
      <Toasts />
    </>
  );
}
