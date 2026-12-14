/** Who it is for, checking the order, and placing it. */
import { useEffect, useState, type FormEvent } from 'react';
import { HiOutlinePhone, HiOutlinePlus } from 'react-icons/hi2';
import { createCustomer, fetchCustomers, placeOrder, previewOrder, type Customer, type Payment, type Preview } from '../lib/data';
import { lkr, titleOf } from '../lib/format';
import { haptics, messageOf } from '../lib/util';
import { useAgent } from '../stores/agent';
import { toast } from '../stores/toast';
import { back, popToTabs, push, replace, setTab, type Routes } from '../nav/nav';
import { useFocused } from '../nav/context';
import Screen from '../ui/Screen';
import { Button, Chips, Field, Notice, Row, Sheet, Spinner } from '../ui/controls';

/** Choosing who an order is for, or just looking through the agent's customers. */
export function Customers({ picking }: Routes['customers']) {
  const setCustomer = useAgent((s) => s.setCustomer);
  // Asks again on coming back, so that a customer just added is there.
  const focused = useFocused();
  const [open, setOpen] = useState<Customer | null>(null);
  const [search, setSearch] = useState('');
  const [list, setList] = useState<Customer[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!focused) return;
    let current = true;
    // A moment's pause, so typing a name does not ask the server for every letter.
    const timer = setTimeout(() => {
      fetchCustomers(search.trim())
        .then((found) => { if (current) { setList(found); setError(''); } })
        .catch((err) => { if (current) setError(messageOf(err, 'Could not load customers')); });
    }, search ? 300 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [search, focused]);

  /** Remembered for the cart, so the customer is not asked for twice. */
  function startOrder(customer: Customer) {
    setCustomer(customer);
    popToTabs(() => setTab('shop'));
    toast.info(`Ordering for ${customer.firstName} ${customer.lastName}`);
  }

  return (
    <Screen back={picking ? 'Who is it for?' : 'My customers'}
      footer={<Button variant="quiet" icon={HiOutlinePlus} title="New customer" onClick={() => push('newCustomer', { picking })} />}>
      <Field label="Name or phone number" type="search" value={search} onValue={setSearch} />
      {error && <p className="muted gap">{error}</p>}
      {!error && !list && <div className="wait"><Spinner /></div>}
      {!error && list?.length === 0 && <p className="muted gap">No customers found.</p>}
      {list?.map((c) => (
        <Row key={c.id} title={`${c.firstName} ${c.lastName}`} sub={[c.phoneNumber, c.address?.city].filter(Boolean).join(' · ')}
          onClick={() => (picking ? (setCustomer(c), push('review')) : setOpen(c))} />
      ))}
      {open && (
        <Sheet label={`${open.firstName} ${open.lastName}`} onClose={() => setOpen(null)}>
          {(close) => (
            <>
              <h2 className="center">{open.firstName} {open.lastName}</h2>
              <p className="muted center">{open.phoneNumber}</p>
              <div className="stack">
                <Button title="New order" onClick={() => close(() => startOrder(open))} />
                <a className="button quiet" href={`tel:${open.phoneNumber}`}><HiOutlinePhone size={20} />Call</a>
              </div>
            </>
          )}
        </Sheet>
      )}
    </Screen>
  );
}

const EMPTY = { firstName: '', lastName: '', phoneNumber: '', street: '', city: '', district: '', postalCode: '' };

export function NewCustomer({ picking }: Routes['newCustomer']) {
  const setCustomer = useAgent((s) => s.setCustomer);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onValue: (text: string) => setForm((f) => ({ ...f, [key]: text })),
    enterKeyHint: (key === 'postalCode' ? 'done' : 'next') as 'done' | 'next',
  });

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (saving) return;
    const phoneNumber = form.phoneNumber.replace(/[\s-]/g, '').replace(/^(\+94|94)(?=\d{9}$)/, '0');
    const fail = (title: string) => { haptics.error(); toast.error(title); };
    if (!form.firstName.trim() || !form.lastName.trim()) return fail('Add the first and last name');
    if (!/^0\d{9}$/.test(phoneNumber)) return fail('The phone number needs 10 digits, starting with 0');
    if (!form.district.trim()) return fail('Add the district');

    setSaving(true);
    try {
      const customer = await createCustomer({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), phoneNumber,
        address: {
          street: form.street.trim(), city: form.city.trim(),
          district: form.district.trim(), postalCode: form.postalCode.trim(),
        },
      });
      if (picking) {
        setCustomer(customer);
        replace('review');
      } else {
        toast.success('Customer saved');
        back();
      }
    } catch (err) {
      fail(messageOf(err, 'Could not save the customer'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen back="New customer" footer={<Button title={picking ? 'Save and continue' : 'Save customer'} onClick={() => save()} loading={saving} />}>
      <form onSubmit={save} noValidate>
        <Field label="First name" autoComplete="off" autoCapitalize="words" {...field('firstName')} />
        <Field label="Last name" autoComplete="off" autoCapitalize="words" {...field('lastName')} />
        <Field label="Phone number" type="tel" autoComplete="off" {...field('phoneNumber')} />
        <Field label="Street (optional)" autoComplete="off" {...field('street')} />
        <Field label="City (optional)" autoComplete="off" {...field('city')} />
        <Field label="District" autoComplete="off" {...field('district')} />
        <Field label="Postal code (optional)" inputMode="numeric" autoComplete="off" {...field('postalCode')} />
        <button type="submit" hidden />
      </form>
    </Screen>
  );
}

export function Review() {
  const { products, cart, customer, clearCart, reload } = useAgent();
  const focused = useFocused();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [problem, setProblem] = useState('');
  const [payment, setPayment] = useState<Payment>('COD');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const phone = customer?.phoneNumber;

  // The server prices the order, so the total shown is the one that will be charged.
  useEffect(() => {
    if (!phone || products.length === 0 || !focused) return;
    let current = true;
    // The old price must not stay up while the new one is worked out.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(null);
    setProblem('');
    previewOrder(cart, products, phone)
      .then((p) => { if (current) setPreview(p); })
      .catch((err) => { if (current) setProblem(messageOf(err, 'Could not price this order')); });
    return () => { current = false; };
  }, [cart, products, phone, focused]);

  if (!customer || products.length === 0) {
    return <Screen back="Check order"><p className="muted">{placing ? '' : 'Nothing to order.'}</p></Screen>;
  }

  const short = preview?.shortages.map((s) => `${s.productName}: only ${s.available} left`).join('\n');

  async function place() {
    setPlacing(true);
    try {
      const order = await placeOrder(cart, products, customer!.phoneNumber, payment, notes);
      haptics.confirm();
      const placed = { id: order.id, number: order.orderNumber, customer: `${customer!.firstName} ${customer!.lastName}` };
      popToTabs(() => {
        setTab('shop');
        push('placed', placed);
      });
      clearCart();
      reload(); // stock has moved
    } catch (err) {
      haptics.error();
      toast.error(messageOf(err, 'Could not place the order'));
      setPlacing(false);
    }
  }

  return (
    <Screen back="Check order"
      footer={<Button title="Place order" onClick={place} loading={placing} disabled={!preview || !!short} />}>
      <div className="panel">
        <h2>{customer.firstName} {customer.lastName}</h2>
        <p className="muted">{[customer.phoneNumber, customer.address?.city].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="panel">
        {products.map((p) => <p key={p.id}>{titleOf(p)} × {cart[p.id]}</p>)}
        <div className="total plain">
          <span className="muted">Total</span><strong className="amount">{preview ? lkr(preview.total) : '…'}</strong>
        </div>
      </div>
      {(short || problem) && <p className="problem">{short || problem}</p>}
      <p className="label">Payment</p>
      <Chips<Payment> value={payment} onChange={setPayment}
        options={[{ key: 'COD', label: 'Cash on delivery' }, { key: 'CREDIT', label: 'Credit' }]} />
      <Field label="Note for delivery (optional)" value={notes} onValue={setNotes} />
    </Screen>
  );
}

export function Placed({ id, number, customer }: Routes['placed']) {
  return (
    <Screen footer={(
      <>
        <Button variant="quiet" title="See the order" onClick={() => replace('order', { id })} />
        <Button title="Back to shop" onClick={back} />
      </>
    )}>
      <Notice mood="excited" height={220} title="Order placed" sub={`${number} for ${customer}`} />
    </Screen>
  );
}
