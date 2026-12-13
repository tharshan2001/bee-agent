/** Earnings, payouts, alerts and the agent's own page. */
import { useState } from 'react';
import {
  IoCashOutline, IoChevronForward, IoEllipse, IoKeyOutline, IoLogOutOutline, IoPeopleOutline, IoPhonePortraitOutline, IoReceiptOutline,
} from 'react-icons/io5';
import {
  fetchAlerts, fetchCommissions, fetchMe, fetchOrders, fetchPayouts, readAlert, readAllAlerts, type Alert,
} from '../lib/data';
import { formatDate, lkr, shortDate, timeAgo, type Stage } from '../lib/format';
import { useLoad } from '../hooks';
import { useAgent } from '../stores/agent';
import { useAuth } from '../stores/auth';
import { install, useInstall } from '../pwa';
import { popToTabs, push, setTab } from '../nav/nav';
import Screen, { Waiting } from '../ui/Screen';
import Mascot from '../ui/Mascot';
import { Button, Link, Notice, Row, Sheet } from '../ui/controls';
import { Status } from '../ui/parts';

const STAGES: Record<string, Stage> = {
  PENDING: { label: 'Waiting', tone: 'plain' }, CALCULATED: { label: 'Waiting', tone: 'plain' },
  APPROVED: { label: 'Approved', tone: 'busy' }, PROCESSING: { label: 'Being paid', tone: 'busy' },
  PAID: { label: 'Paid', tone: 'ok' }, REJECTED: { label: 'Rejected', tone: 'bad' },
  ERROR: { label: 'Check with office', tone: 'bad' }, CANCELLED: { label: 'Cancelled', tone: 'bad' },
};
const OWED = ['PENDING', 'CALCULATED', 'APPROVED', 'PROCESSING'];
const STEP = 30;

/** Commissions with the customer's name, which is on the order and not on the commission. */
async function fetchEarnings() {
  const [commissions, orders] = await Promise.all([fetchCommissions(), fetchOrders().catch(() => [])]);
  const names = new Map(orders.map((o) => [o.id, o.customerName]));
  return commissions.map((c) => ({ ...c, customerName: c.orderId ? names.get(c.orderId) : undefined }));
}

export function Earnings() {
  const { data, error, reload } = useLoad(fetchEarnings);
  const [shown, setShown] = useState(STEP);
  if (!data) return <Waiting error={error} onRetry={reload} />;

  const owed = data.filter((c) => OWED.includes(c.status)).reduce((sum, c) => sum + c.commissionAmount, 0);

  return (
    <Screen onRefresh={reload}>
      <div className="panel owed">
        <div className="grow">
          <p className="muted">Waiting to be paid</p>
          <p className="big">{lkr(owed)}</p>
          <Link title="See payouts" icon={IoChevronForward} iconAfter onClick={() => push('payouts')} />
        </div>
        <Mascot mood="cash" height={104} />
      </div>
      {data.length === 0 && <p className="muted gap">Commission from your orders shows here.</p>}
      {data.slice(0, shown).map((c) => (
        <button key={c.id} className="order" onClick={c.orderId ? () => push('order', { id: c.orderId! }) : undefined}>
          <span className="order-icon"><IoCashOutline size={22} /></span>
          <span className="grow">
            <Status stage={STAGES[c.status] ?? { label: c.status, tone: 'plain' }} />
            <span className="order-name">{c.customerName || c.orderNumber}</span>
            <span className="order-date">{shortDate(c.createdAt)}</span>
          </span>
          <span className="order-amount">{lkr(c.commissionAmount)}</span>
        </button>
      ))}
      {data.length > shown && <Link title="Show more" onClick={() => setShown(shown + STEP)} />}
    </Screen>
  );
}

/**
 * Money paid to the agent. A commission is paid before the office makes a statement for it,
 * so paid commissions that are on no statement are listed too.
 */
async function fetchPaid() {
  const [statements, commissions] = await Promise.all([fetchPayouts(), fetchCommissions()]);
  return [
    ...statements.map((p) => ({ id: p.id, date: p.paidAt || p.createdAt, note: 'Statement', amount: p.totalAmount })),
    ...commissions.filter((c) => c.status === 'PAID' && !c.payoutId)
      .map((c) => ({ id: c.id, date: c.paidAt || c.createdAt, note: c.orderNumber, amount: c.commissionAmount })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function Payouts() {
  const { data, error, reload } = useLoad(fetchPaid);
  if (!data) return <Waiting back="Payouts" error={error} onRetry={reload} />;
  return (
    <Screen back="Payouts" onRefresh={reload}>
      {data.length === 0 && <Notice mood="calm" title="No payouts yet" sub="Money paid to you shows here." />}
      {data.map((p) => <Row key={p.id} title={formatDate(p.date)} sub={p.note} right={lkr(p.amount)} />)}
    </Screen>
  );
}

const isBadNews = (a: Alert) => /reject|fail|cancel|suspended/.test(`${a.type} ${a.title}`.toLowerCase().replace('unsuspended', ''));

export function Alerts() {
  const refreshUnread = useAgent((s) => s.refreshUnread);
  const { data, error, reload } = useLoad(fetchAlerts);
  if (!data) return <Waiting back="Alerts" error={error} onRetry={reload} />;

  async function open(alert: Alert) {
    if (!alert.read) {
      await readAlert(alert.id).catch(() => {});
      refreshUnread();
    }
    if (alert.referenceType === 'order' && alert.referenceId) push('order', { id: alert.referenceId });
    else if (alert.referenceType === 'commission') popToTabs(() => setTab('earnings'));
    else reload();
  }

  async function readAll() {
    await readAllAlerts().catch(() => {});
    refreshUnread();
    reload();
  }

  return (
    <Screen back="Alerts" onRefresh={reload}>
      {data.some((a) => !a.read) && <Link title="Mark all read" onClick={readAll} />}
      {data.length === 0 && <Notice mood="calm" title="No alerts" sub="You are all caught up." />}
      {data.map((a) => (
        <Row key={a.id} title={a.title} sub={`${a.message} · ${timeAgo(a.createdAt)}`} bold={!a.read} danger={isBadNews(a)}
          left={<IoEllipse size={10} className={a.read ? 'mark read' : 'mark'} />} onClick={() => open(a)} />
      ))}
    </Screen>
  );
}

export function Profile() {
  const logout = useAuth((s) => s.logout);
  const { data: me } = useLoad(fetchMe);
  const [asking, setAsking] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const installable = useInstall();

  return (
    <Screen>
      <h1 className="who">{me ? `${me.firstName} ${me.lastName}` : ' '}</h1>
      <p className="muted">{me ? [`Agent ${me.agentCode}`, me.locationName || me.city].filter(Boolean).join(' · ') : ' '}</p>
      <div className="menu">
        <Row left={<IoPeopleOutline size={22} />} title="My customers" onClick={() => push('customers', { picking: false })} />
        <Row left={<IoReceiptOutline size={22} />} title="Payouts" onClick={() => push('payouts')} />
        <Row left={<IoKeyOutline size={22} />} title="Change password" onClick={() => push('password')} />
        {installable && (
          <Row left={<IoPhonePortraitOutline size={22} />} title="Add to home screen"
            onClick={() => (installable === 'prompt' ? install() : setShowSteps(true))} />
        )}
        <Row left={<IoLogOutOutline size={22} />} title="Log out" danger onClick={() => setAsking(true)} />
      </div>
      {asking && (
        <Sheet label="Log out?" onClose={() => setAsking(false)}>
          {(close) => (
            <>
              <Mascot mood="thinking" height={102} />
              <h2 className="center">Log out?</h2>
              <div className="stack">
                <Button variant="danger" title="Log out" onClick={() => close(logout)} />
                <Link title="Cancel" onClick={() => close()} />
              </div>
            </>
          )}
        </Sheet>
      )}
      {showSteps && (
        <Sheet label="Add to home screen" onClose={() => setShowSteps(false)}>
          {(close) => (
            <>
              <h2 className="center">Add to home screen</h2>
              <p className="muted center">In Safari, tap the Share button, then “Add to Home Screen”.</p>
              <div className="stack"><Button title="OK" onClick={() => close()} /></div>
            </>
          )}
        </Sheet>
      )}
    </Screen>
  );
}
