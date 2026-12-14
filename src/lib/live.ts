/**
 * The server's live channel: it says that something of this person's has changed, and the screens
 * load it again. The message itself is not read, so a missed one costs nothing but a late refresh.
 */
import { create } from 'zustand';

/** Goes up whenever the screen on show should load again. */
export const useLive = create<{ tick: number }>(() => ({ tick: 0 }));
export const changed = () => useLive.setState((s) => ({ tick: s.tick + 1 }));

/**
 * Stays connected until the returned function is called. `credentials` is asked before every
 * connection, as both kinds run out. `told` also runs on connecting, to catch up on what was missed.
 */
export function listen(credentials: () => Promise<Record<string, string>>, queues: string[], told: () => void) {
  let stop = () => {};
  let stopped = false;
  import('@stomp/stompjs').then(({ Client }) => {
    if (stopped) return;
    const client = new Client({
      brokerURL: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/websocket`,
      reconnectDelay: 10_000,
      beforeConnect: async () => { client.connectHeaders = await credentials().catch(() => ({})); },
      onConnect: () => {
        queues.forEach((queue) => client.subscribe(queue, told));
        told();
      },
    });
    client.activate();
    stop = () => { client.deactivate(); };
  }).catch(() => {});
  return () => { stopped = true; stop(); };
}
