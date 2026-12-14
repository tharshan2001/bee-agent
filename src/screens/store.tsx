/** Ordering without an account: delivery details, the code, and a customer's own pages. */
import { useEffect, useState, type FormEvent } from 'react';
import { HiOutlineArrowRightOnRectangle, HiOutlineDocumentText, HiOutlineHome } from 'react-icons/hi2';
import {
  DISTRICTS, fetchShopOrder, fetchShopOrders, localPhone, placeShopOrder, saveDetails, sendCode, verifyCode,
  type Details, type ShopOrder,
} from '../lib/shop';
import { fetchPhotos } from '../lib/data';
import { formatDateTime, lkr, shortDate, stageOf } from '../lib/format';
import { haptics, messageOf } from '../lib/util';
import { useLoad } from '../hooks';
import { useAgent } from '../stores/agent';
import { useCustomer } from '../stores/customer';
import { toast } from '../stores/toast';
import { back, popToTabs, push, replace, setTab, type Routes } from '../nav/nav';
import Screen, { Waiting } from '../ui/Screen';
import InstallRow from '../ui/InstallRow';
import { Button, Chips, Field, Link, Notice, Row, Sheet } from '../ui/controls';
import { ProductImage, Status } from '../ui/parts';
import { REACHED, STEPS } from './orders';

const fail = (title: string) => { haptics.error(); toast.error(title); };
const isMobile = (phone: string) => /^07\d{8}$/.test(phone);
const districts = DISTRICTS.map((d) => ({ key: d, label: d }));

/** Places what is in the cart, then shows that it is done. */
async function order(details: Details, phone: string) {
  const { products, cart, clearCart, reload } = useAgent.getState();
  const items = products.filter((p) => cart[p.id]).map((p) => ({ itemCode: p.itemCode, quantity: cart[p.id] }));
  const placed = await placeShopOrder(details, items);
  haptics.confirm();
  useCustomer.getState().signedIn({ phone, ...details });
  popToTabs(() => {
    setTab('shop');
    push('placed', { id: placed.id, number: placed.orderNumber, customer: phone });
  });
  clearCart();
  reload(); // stock has moved
}

/**
 * The phone number comes first, so someone who has ordered before is never asked for their details again:
 * the code signs them in, and what they gave last time is already there.
 */
export function DeliveryDetails() {
  const me = useCustomer((s) => s.me);
  // Starts over when someone signs in or out, from what is known about them then.
  return <Checkout key={me?.phone ?? ''} />;
}

function Checkout() {
  const me = useCustomer((s) => s.me);
  const { count, total } = useAgent();
  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(me?.district ?? '');
  const [address, setAddress] = useState(me?.address ?? '');
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = me?.name && me.address && me.district && DISTRICTS.includes(me.district)
    ? { name: me.name, district: me.district, address: me.address } : null;
  const ready = !changing && saved;

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (!me) {
      const mobile = localPhone(phone);
      if (!isMobile(mobile)) return fail('Enter a mobile number, like 077 123 4567');
      setBusy(true);
      try {
        await sendCode(mobile);
        push('code', { phone: mobile, checkout: true });
      } catch (err) {
        fail(messageOf(err, 'Could not send the code'));
      } finally {
        setBusy(false);
      }
      return;
    }
    let details = ready || null;
    if (!details) {
      if (!name.trim()) return fail('Add your name');
      if (!district) return fail('Choose your district');
      if (!address.trim()) return fail('Add the address');
      details = { name: name.trim(), district, address: address.trim() };
    }
    setBusy(true);
    try {
      await order(details, me.phone);
    } catch (err) {
      if ((err as { response?: { status?: number } }).response?.status === 401) useCustomer.getState().forget();
      fail(messageOf(err, 'Could not place the order'));
    } finally {
      setBusy(false);
    }
  }

  if (count === 0) return <Screen back="Your details"><p className="muted">{busy ? '' : 'Your cart is empty.'}</p></Screen>;

  return (
    <Screen back={ready ? 'Delivery' : 'Your details'} footer={(
      <>
        <p className="muted center">{lkr(total)} · Cash on delivery</p>
        <Button title={me ? 'Place order' : 'Send code'} onClick={() => submit()} loading={busy} />
      </>
    )}>
      {ready ? (
        <>
          <p className="label">Deliver to</p>
          <p>{ready.name}</p>
          <p className="muted">{me?.phone}</p>
          <p className="muted">{ready.address}, {ready.district}</p>
          <Link title="Change address" onClick={() => setChanging(true)} />
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          {!me ? (
            <>
              <Field label="Phone" type="tel" autoComplete="tel" placeholder="07X XXX XXXX" value={phone} onValue={setPhone} />
              <p className="muted small gap">We will send you a 6-digit code by SMS. We deliver in the North and East only.</p>
            </>
          ) : (
            <>
              {/* A name on record is kept; only the delivery address follows what is typed here. */}
              {!me.name && <Field label="Name" autoComplete="name" autoCapitalize="words" value={name} onValue={setName} />}
              <p className="label">District</p>
              <Chips value={district} onChange={setDistrict} options={districts} />
              <p className="muted small gap">We deliver in the North and East only.</p>
              <Field label="Address" autoComplete="street-address" value={address} onValue={setAddress} />
            </>
          )}
          <button type="submit" hidden />
        </form>
      )}
    </Screen>
  );
}

const WAIT = 45;

export function EnterCode({ phone, checkout }: Routes['code']) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(WAIT);

  useEffect(() => {
    if (left === 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    if (code.length !== 6) return fail('Enter the 6-digit code');
    setBusy(true);
    try {
      const me = await verifyCode(phone, code);
      haptics.confirm();
      useCustomer.getState().signedIn(me);
      if (checkout) back(); // to the order, now with their details on it
      else popToTabs(() => setTab('orders'));
    } catch (err) {
      fail(messageOf(err, 'Could not check the code'));
      setBusy(false);
    }
  }

  async function again() {
    try {
      await sendCode(phone);
      setLeft(WAIT);
      toast.info('A new code is on its way');
    } catch (err) {
      fail(messageOf(err, 'Could not send the code'));
    }
  }

  return (
    <Screen back="Enter code"
      footer={<Button title={checkout ? 'Continue' : 'Sign in'} onClick={() => submit()} loading={busy} disabled={code.length !== 6} />}>
      <form onSubmit={submit} noValidate>
        <p className="muted">We sent a code to {phone}.</p>
        <div className="box code">
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label="6-digit code" autoFocus
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
        </div>
        {left > 0 ? <p className="muted gap">Send again in 0:{String(left).padStart(2, '0')}</p>
          : <Link title="Send again" onClick={again} />}
        <Link title="Change number" onClick={back} />
      </form>
    </Screen>
  );
}

export function CustomerSignIn() {
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    const mobile = localPhone(phone);
    if (!isMobile(mobile)) return fail('Enter a mobile number, like 077 123 4567');
    setBusy(true);
    try {
      await sendCode(mobile);
      push('code', { phone: mobile });
    } catch (err) {
      fail(messageOf(err, 'Could not send the code'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen back="Sign in" footer={(
      <>
        <Button title="Send code" onClick={() => submit()} loading={busy} />
        <Link title="Agent sign in" onClick={() => push('agentSignIn')} />
      </>
    )}>
      <form onSubmit={submit} noValidate>
        <Field label="Phone" type="tel" autoComplete="tel" placeholder="07X XXX XXXX" value={phone} onValue={setPhone} />
        <p className="muted small gap">We will send you a 6-digit code by SMS.</p>
      </form>
      <InstallRow />
    </Screen>
  );
}

const title = (o: ShopOrder) => (o.items.length > 1 ? `${o.items[0].name} and ${o.items.length - 1} more` : o.items[0]?.name ?? o.orderNumber);

export function MyOrders() {
  const { data, error, reload } = useLoad(fetchShopOrders);
  if (!data) return <Waiting error={error} onRetry={reload} />;
  return (
    <Screen onRefresh={reload}>
      {data.length === 0 && <Notice mood="calm" title="No orders yet" sub="Orders you place show here." />}
      {data.map((o) => (
        <button key={o.id} className="order" onClick={() => push('order', { id: o.id })}>
          <span className="order-icon"><HiOutlineDocumentText size={22} /></span>
          <span className="grow">
            <Status stage={stageOf(o)} />
            <span className="order-name">{title(o)}</span>
            <span className="order-date">{shortDate(o.createdAt)}</span>
          </span>
          <span className="order-amount">{lkr(o.totalAmount)}</span>
        </button>
      ))}
    </Screen>
  );
}

export function MyOrder({ id }: Routes['order']) {
  const { data: found, error, reload } = useLoad(() => fetchShopOrder(id));
  const [photos, setPhotos] = useState<Record<string, string | undefined>>({});
  const ids = found?.items.map((item) => item.productId).join() ?? '';
  useEffect(() => {
    if (ids) fetchPhotos(ids.split(',')).then(setPhotos);
  }, [ids]);

  if (!found) return <Waiting back="Order" error={error} onRetry={reload} />;
  const stage = stageOf(found);
  const reached = REACHED[stage.label];

  return (
    <Screen back={found.orderNumber} onRefresh={reload}>
      <p className="muted gap">{formatDateTime(found.createdAt)}</p>
      <div className="panel">
        {found.items.map((item) => (
          <div key={item.productId} className="item">
            <ProductImage product={{ imageUrls: photos[item.productId] ? [photos[item.productId]!] : [] }} size={52} />
            <div className="grow">
              <p className="line-name">{item.name}</p>
              <p className="muted small">{item.quantity} × {lkr(item.unitPrice)}</p>
            </div>
            <span className="price">{lkr(item.subtotal)}</span>
          </div>
        ))}
        <div className="total"><span className="muted">Pay on delivery</span><strong className="amount">{lkr(found.totalAmount)}</strong></div>
      </div>
      {reached ? (
        <ol className="panel steps">
          {STEPS.map((step, i) => <li key={step} className={i < reached ? 'done' : ''}>{step}</li>)}
        </ol>
      ) : <div className="panel"><Status stage={stage} pill /></div>}
    </Screen>
  );
}

export function CustomerProfile() {
  const { me, signOut, forget } = useCustomer();
  const [leaving, setLeaving] = useState(false);
  if (!me) return null;

  return (
    <Screen onRefresh={() => useCustomer.getState().load().catch(forget)}>
      <h1 className="big">{me.name ?? me.phone}</h1>
      {me.name && <p className="muted">{me.phone}</p>}
      <div className="panel gap">
        <p className="muted small">Delivery address</p>
        <p>{me.address ?? 'Added with your first order'}</p>
        {me.district && <p className="muted small">{me.district}</p>}
      </div>
      {me.name && <Row left={<HiOutlineHome size={22} />} title="Change address" onClick={() => push('address')} />}
      <InstallRow />
      <Row left={<HiOutlineArrowRightOnRectangle size={22} />} title="Sign out" danger onClick={() => setLeaving(true)} />
      {leaving && (
        <Sheet label="Sign out" onClose={() => setLeaving(false)}>
          {(close) => (
            <>
              <h2 className="center">Sign out?</h2>
              <div className="stack">
                <Button title="Sign out" variant="danger" onClick={() => close(() => { setTab('shop'); signOut(); })} />
                <Button title="Stay" variant="quiet" onClick={() => close()} />
              </div>
            </>
          )}
        </Sheet>
      )}
    </Screen>
  );
}

export function ChangeAddress() {
  const me = useCustomer((s) => s.me);
  const [district, setDistrict] = useState(me?.district ?? '');
  const [address, setAddress] = useState(me?.address ?? '');
  const [busy, setBusy] = useState(false);

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (busy || !me?.name) return;
    if (!district) return fail('Choose your district');
    if (!address.trim()) return fail('Add the address');
    setBusy(true);
    try {
      useCustomer.getState().signedIn(await saveDetails({ name: me.name, district, address: address.trim() }));
      toast.success('Address saved');
      back();
    } catch (err) {
      fail(messageOf(err, 'Could not save the address'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen back="Delivery address" footer={<Button title="Save" onClick={() => save()} loading={busy} />}>
      <form onSubmit={save} noValidate>
        <p className="label">District</p>
        <Chips value={district} onChange={setDistrict} options={districts} />
        <Field label="Address" autoComplete="street-address" value={address} onValue={setAddress} />
        <button type="submit" hidden />
      </form>
    </Screen>
  );
}

export function GuestPlaced({ id, number }: Routes['placed']) {
  const phone = useCustomer((s) => s.me?.phone);
  return (
    <Screen footer={(
      <>
        <Button title="Track order" onClick={() => replace('order', { id })} />
        <Link title="Back to shop" onClick={back} />
      </>
    )}>
      <Notice mood="excited" height={220} title="Order placed"
        sub={`We will call ${phone ?? 'you'} to confirm ${number} before we pack it.`} />
    </Screen>
  );
}
