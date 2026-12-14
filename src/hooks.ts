import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCategories, fetchProductPage, type Product } from './lib/data';
import { seed } from './lib/seed';
import { useLive } from './lib/live';
import { messageOf, store } from './lib/util';
import { useFocused } from './nav/context';

/** Loads each time the screen is looked at, or the server says it changed, keeping the old data on screen meanwhile. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  const focused = useFocused();
  const tick = useLive((s) => s.tick);

  const reload = useCallback(async () => {
    try {
      setData(await latest.current());
      setError(null);
    } catch (err) {
      setError(messageOf(err, 'Check your connection and try again'));
    }
  }, []);

  useEffect(() => {
    if (!focused) return;
    reload();
    const seen = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, [focused, reload]);

  // Only for news that arrives while looking; coming into focus loads above.
  const seenTick = useRef(tick);
  useEffect(() => {
    if (tick === seenTick.current) return;
    seenTick.current = tick;
    if (focused) reload();
  }, [tick, focused, reload]);

  return { data, error, reload };
}

/** How far a finger has to travel one way before the header answers, so small wobbles do nothing. */
const SLACK = 16;

/** Hides a header while the list is read downwards and brings it back on the first real scroll up. */
export function useHideOnScroll(height: number) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  const travelled = useRef(0);

  const onScroll = useCallback((el: HTMLElement) => {
    // The bounce past either end is not the reader changing direction.
    const y = Math.min(Math.max(el.scrollTop, 0), Math.max(0, el.scrollHeight - el.clientHeight));
    const step = y - last.current;
    last.current = y;
    // Turning round starts the count again.
    travelled.current = step * travelled.current < 0 ? step : travelled.current + step;
    if (y <= height) setHidden(false);
    else if (travelled.current > SLACK) setHidden(true);
    else if (travelled.current < -SLACK) setHidden(false);
  }, [height]);

  const show = useCallback(() => { travelled.current = 0; last.current = 0; setHidden(false); }, []);
  return { hidden, onScroll, show };
}

/** The height of an element, followed as it changes. */
export function useHeight() {
  const [height, setHeight] = useState(0);
  const watch = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    watch.current?.disconnect();
    if (!el) return;
    watch.current = new ResizeObserver(() => setHeight(el.offsetHeight));
    watch.current.observe(el);
  }, []);
  return [ref, height] as const;
}

type Filter = Parameters<typeof fetchProductPage>[1];
interface Fetched { page: number; products: Product[]; hasMore: boolean }
/** The page after the one on screen, fetched while the agent is still looking at this one. */
interface Ahead { from: number; mine: number; done: boolean; result: Promise<Fetched | null> }

/** The catalogue for one chip and search, loaded a page at a time as it is scrolled. */
export function useProducts({ category, offers, search }: Filter, version: number) {
  const plain = !category && !offers && !search;
  // The whole catalogue starts from what the page arrived with, and is brought up to date behind it.
  const [products, setProducts] = useState<Product[]>(() => (plain ? seed.products : []));
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(() => !plain || seed.products.length === 0);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  // Which list is being filled; an answer for an earlier one is thrown away.
  const list = useRef(0);
  const next = useRef(0);
  const busy = useRef(false);
  const ahead = useRef<Ahead | null>(null);

  const fetchFrom = useCallback(async (from: number): Promise<Fetched> => {
    let page = from;
    let result = await fetchProductPage(page, { category, offers, search });
    // A page of nothing but unsellable products would leave the list stuck.
    while (result.products.length === 0 && result.hasMore) {
      result = await fetchProductPage(++page, { category, offers, search });
    }
    return { page, ...result };
  }, [category, offers, search]);

  /** Starts the next page, and warms the pictures on it, so that scrolling onto it waits for nothing. */
  const prefetch = useCallback((from: number, mine: number) => {
    const entry: Ahead = {
      from, mine, done: false,
      result: fetchFrom(from).then((r) => {
        r.products.forEach((p) => { if (p.imageUrls?.[0]) new Image().src = p.imageUrls[0]; });
        return r;
      }).catch(() => null).finally(() => { entry.done = true; }),
    };
    ahead.current = entry;
  }, [fetchFrom]);

  const load = useCallback(async (from: number, mine: number) => {
    busy.current = true;
    setError(null);
    try {
      const held = ahead.current;
      ahead.current = null;
      const fetched = (held && held.from === from && held.mine === mine ? await held.result : null) ?? await fetchFrom(from);
      const { page, ...result } = fetched;
      if (mine !== list.current) return;
      next.current = page + 1;
      setHasMore(result.hasMore);
      if (result.hasMore) prefetch(page + 1, mine);
      setStale(false);
      setProducts((prev) => {
        if (from === 0) return result.products;
        // A product added meanwhile pushes one onto the next page again.
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...result.products.filter((p) => !seen.has(p.id))];
      });
      if (from === 0 && plain) {
        seed.products = result.products;
        store.set('agent-products', result.products);
      }
    } catch (err) {
      const cached = from === 0 && plain ? store.get<Product[]>('agent-products') : null;
      if (mine !== list.current) return;
      if (cached) { setProducts(cached); setHasMore(false); setStale(true); }
      else setError(messageOf(err, 'Could not load the products'));
    } finally {
      if (mine === list.current) { busy.current = false; setLoading(false); setMore(false); }
    }
  }, [fetchFrom, prefetch, plain]);

  const refresh = useCallback(() => load(0, ++list.current), [load]);

  useEffect(() => {
    const mine = ++list.current;
    busy.current = true;
    ahead.current = null;
    // A new choice empties the list before the next one is asked for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProducts(plain ? seed.products : []);
    setHasMore(false);
    setStale(false);
    setError(null);
    setLoading(!plain || seed.products.length === 0);
    setMore(false);
    // Waits for a pause in typing before asking.
    const timer = setTimeout(() => load(0, mine), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search, version, plain]);

  const loadMore = useCallback(() => {
    if (busy.current || !hasMore) return;
    // Already fetched: it joins the list at once, with no spinner.
    if (!ahead.current?.done) setMore(true);
    load(next.current, list.current);
  }, [hasMore, load]);

  return { products, loading, error, stale, more, loadMore, refresh };
}

/** The names for the chips: categories with something to sell, and whether anything is on offer. */
export function useCategories(version: number) {
  const [categories, setCategories] = useState<string[]>(() => (seed.categories.length ? seed.categories : store.get<string[]>('agent-categories') ?? []));
  const [hasOffers, setHasOffers] = useState(() => seed.hasOffers);

  useEffect(() => {
    fetchCategories().then((all) => {
      const names = all.filter((c) => c.productCount !== 0).map((c) => c.name);
      setCategories(names);
      store.set('agent-categories', names);
    }).catch(() => {});
    fetchProductPage(0, { offers: true }).then((r) => setHasOffers(r.products.length > 0)).catch(() => {});
  }, [version]);

  return { categories, hasOffers };
}

const LONGEST = 12;
/** "Spices & Seasonings" is Spices; if that is still too long, its first word. */
function cut(name: string) {
  const part = name.split(/\s*(?:&|,|\/|\(|\band\b)\s*/i)[0].trim() || name;
  return part.length <= LONGEST ? part : part.split(/\s+/)[0];
}

/** A chip-sized name for a category. */
export function shortName(name: string, all: string[]) {
  if (name.length <= LONGEST) return name;
  let short = cut(name);
  // Two categories must not end up under one word.
  if (all.some((other) => other !== name && cut(other) === short)) short = name;
  return short.length <= LONGEST ? short : `${short.slice(0, LONGEST - 1).trim()}…`;
}
