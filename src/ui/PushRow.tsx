/** "Turn on notifications", until they are on. */
import { useState } from 'react';
import { HiOutlineBell } from 'react-icons/hi2';
import { enablePush, pushState } from '../lib/push';
import { toast } from '../stores/toast';
import { messageOf } from '../lib/util';
import { Row } from './controls';

export default function PushRow() {
  const [state, setState] = useState(pushState);
  const [busy, setBusy] = useState(false);
  if (!state || state === 'on') return null;

  async function turnOn() {
    if (state === 'install') return toast.info('Add eBee to your home screen first');
    if (state === 'blocked') return toast.info('Allow notifications for eBee in your phone settings');
    if (busy) return;
    setBusy(true);
    try {
      if (await enablePush()) toast.success('Notifications are on');
    } catch (err) {
      toast.error(messageOf(err, 'Could not turn on notifications'));
    } finally {
      setState(pushState());
      setBusy(false);
    }
  }

  const sub = state === 'blocked' ? 'Blocked on this phone' : state === 'install' ? 'Add to home screen first' : undefined;
  return <Row left={<HiOutlineBell size={22} />} title="Turn on notifications" sub={sub} onClick={turnOn} />;
}
