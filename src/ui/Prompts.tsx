/** The bee asks for notifications, or offers the app: once a day each, until the answer is yes. */
import { useEffect, useState } from 'react';
import { enablePush, pushState } from '../lib/push';
import { install, useInstall } from '../pwa';
import { useNav, type Entry } from '../nav/nav';
import { toast } from '../stores/toast';
import { messageOf, store } from '../lib/util';
import { Button, Sheet } from './controls';
import Mascot from './Mascot';

const WAIT = 4000;
/** Pages inside other apps on iPhones have no "Add to Home Screen". */
const INSIDE_ANOTHER_APP = /FBAN|FBAV|Instagram|Line\//.test(navigator.userAgent);

type Ask = 'notify' | 'prompt' | 'ios';
const askedKey = (ask: Ask) => (ask === 'notify' ? 'ebee-notify-asked' : 'ebee-install-asked');
const askedToday = (ask: Ask) => store.get<string>(askedKey(ask)) === new Date().toDateString();
/** One pop-up a visit, so that closing one does not bring up the next. */
let askedThisVisit = false;

const topOf = (stack: Entry[]) => stack.filter((e) => !e.leaving).slice(-1)[0]?.route.name;

export default function Prompts() {
  const installable = useInstall();
  const onShop = useNav((s) => s.tab === 'shop' && !topOf(s.stack));
  const onTabs = useNav((s) => !topOf(s.stack));
  // The one screen worth interrupting: an order has just been placed and there is news to come.
  const justOrdered = useNav((s) => topOf(s.stack) === 'placed');
  const [asking, setAsking] = useState<Ask | null>(null);

  useEffect(() => {
    if (asking || (askedThisVisit && !justOrdered)) return;
    const notify = (onTabs || justOrdered) && pushState() === 'off' && !askedToday('notify');
    const offer = onShop && !(installable === 'ios' && INSIDE_ANOTHER_APP) ? installable : null;
    const ask: Ask | null = notify ? 'notify' : offer && !askedToday(offer) ? offer : null;
    if (!ask) return;
    const timer = setTimeout(() => {
      askedThisVisit = true;
      store.set(askedKey(ask), new Date().toDateString());
      setAsking(ask);
    }, WAIT);
    return () => clearTimeout(timer);
  }, [asking, onShop, onTabs, justOrdered, installable]);

  if (!asking) return null;
  const title = asking === 'notify' ? 'Turn on notifications' : 'Install eBee Agents';
  const sub = asking === 'ios' ? 'Tap the Share button, then “Add to Home Screen”.'
    : asking === 'prompt' ? 'Add it to your home screen and order in one tap.'
      : 'Hear about your orders and commissions as they change.';

  const turnOn = () => {
    // Asked for at once: the browser only allows it straight from the tap.
    enablePush()
      .then((on) => { if (on) toast.success('Notifications are on'); })
      .catch((err) => toast.error(messageOf(err, 'Could not turn on notifications')));
  };

  return (
    <Sheet label={title} onClose={() => setAsking(null)}>
      {(close) => (
        <>
          <Mascot mood={asking === 'notify' ? 'happy' : 'excited'} height={140} />
          <h2 className="center">{title}</h2>
          <p className="muted center">{sub}</p>
          <div className="stack">
            {asking === 'prompt' && <Button title="Install" onClick={() => { install(); close(); }} />}
            {asking === 'notify' && <Button title="Turn on" onClick={() => { turnOn(); close(); }} />}
            <Button title={asking === 'ios' ? 'OK' : 'Not now'} variant={asking === 'ios' ? 'primary' : 'quiet'} onClick={() => close()} />
          </div>
        </>
      )}
    </Sheet>
  );
}
