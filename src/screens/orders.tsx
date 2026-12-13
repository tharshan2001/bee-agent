/** The agent's orders, and one of them. */
import { useEffect, useRef, useState } from 'react';
import { IoCloseCircle, IoCubeOutline, IoSearch } from 'react-icons/io5';
import { fetchOrder, fetchOrders, fetchPhotos } from '../lib/data';
import { formatDateTime, lkr, shortDate, stageOf } from '../lib/format';
import { useHeight, useHideOnScroll, useLoad } from '../hooks';
import { push, type Routes } from '../nav/nav';
import Screen, { Scroller, Waiting } from '../ui/Screen';
import Mascot from '../ui/Mascot';
import { Notice } from '../ui/controls';
import { ProductImage, Status } from '../ui/parts';

const STEP = 30;

export function Orders() {
  const { data, error, reload } = useLoad(fetchOrders);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(STEP);
  // The search lies over the list and slides away whole, as in the shop.
  const [headerRef, headerHeight] = useHeight();
  const { hidden, onScroll, show } = useHideOnScroll(headerHeight);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.parentElement?.scrollTo(0, 0); show(); }, [search, show]);

  if (!data) return <Waiting error={error} onRetry={reload} />;

  const words = search.trim().toLowerCase();
  const found = data.filter((o) => `${o.customerName ?? ''} ${o.orderNumber} ${o.customerPhone ?? ''}`.toLowerCase().includes(words));

  return (
    <div className="screen clip">
      <Scroller onRefresh={reload} spinnerTop={headerHeight} style={{ paddingTop: headerHeight }}
        onScroll={(el) => {
          onScroll(el);
          if (el.scrollHeight - el.scrollTop - el.clientHeight < el.clientHeight * 1.5 && shown < found.length) setShown(shown + STEP);
        }}>
        <div ref={list} className="pad">
          {found.slice(0, shown).map((o) => (
            <button key={o.id} className="order" onClick={() => push('order', { id: o.id })}>
              <span className="order-icon"><IoCubeOutline size={22} /></span>
              <span className="grow">
                <Status stage={stageOf(o)} />
                <span className="order-name">{o.customerName || 'Walk-in'}</span>
                <span className="order-date">{shortDate(o.createdAt)}</span>
              </span>
              <span className="order-amount">{lkr(o.totalAmount)}</span>
            </button>
          ))}
          {data.length > 0 && found.length === 0 && <p className="muted gap">No orders found.</p>}
        </div>
        {data.length === 0 && <Notice mood="calm" title="No orders yet" sub="Orders you place show here." />}
      </Scroller>
      <header ref={headerRef} className={`over${hidden ? ' gone' : ''}`} onFocus={show}>
        {data.length > 0 && (
          <div className="pad">
            <div className="search">
              <IoSearch size={20} />
              <input type="search" enterKeyHint="search" value={search} onChange={(e) => { setSearch(e.target.value); setShown(STEP); }}
                placeholder="Name, phone or order number" aria-label="Search orders" />
              {search && <button onClick={() => setSearch('')} aria-label="Clear search"><IoCloseCircle size={20} /></button>}
            </div>
          </div>
        )}
        <div style={{ height: 8 }} />
      </header>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const STEPS = ['Order placed', 'Being packed', 'On the way', 'Delivered'];
// eslint-disable-next-line react-refresh/only-export-components
export const REACHED: Record<string, number> = { 'Order placed': 1, 'Being packed': 2, 'On the way': 3, Delivered: 4 };

export function OrderScreen({ id }: Routes['order']) {
  const { data: order, error, reload } = useLoad(() => fetchOrder(id));
  const [photos, setPhotos] = useState<Record<string, string | undefined>>({});
  const ids = order?.items?.map((item) => item.productId).join() ?? '';
  useEffect(() => {
    if (ids) fetchPhotos(ids.split(',')).then(setPhotos);
  }, [ids]);

  if (!order) return <Waiting back="Order" error={error} onRetry={reload} />;

  const stage = stageOf(order);
  const reached = REACHED[stage.label];

  return (
    <Screen back={order.orderNumber} onRefresh={reload}>
      <div className="panel">
        <h2>{order.customerName || 'Walk-in'}</h2>
        <p className="muted">{[order.customerPhone, formatDateTime(order.createdAt)].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="panel">
        {order.items?.map((item) => (
          <div key={item.id} className="item">
            <ProductImage product={{ imageUrls: photos[item.productId] ? [photos[item.productId]!] : [] }} size={52} />
            <div className="grow">
              <p className="line-name">{item.productName}</p>
              <p className="muted small">{item.quantity}{item.salesUnitName ? ` ${item.salesUnitName}` : ''} × {lkr(item.unitPrice)}</p>
            </div>
            <span className="price">{lkr(item.subtotal)}</span>
          </div>
        ))}
        <div className="total"><span className="muted">Total</span><strong className="amount">{lkr(order.totalAmount)}</strong></div>
      </div>
      {stage.label === 'On the way' && <Mascot mood="parcel" height={120} />}
      {reached ? (
        <ol className="panel steps">
          {STEPS.map((step, i) => <li key={step} className={i < reached ? 'done' : ''}>{step}</li>)}
        </ol>
      ) : (
        <div className="panel">
          <Status stage={stage} pill />
          {order.deliveryFailureReason && <p className="gap">{order.deliveryFailureReason}</p>}
        </div>
      )}
    </Screen>
  );
}
