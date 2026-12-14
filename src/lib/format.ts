import type { Product } from './data';

/** 4500 → "LKR 4,500"; cents only when there are some. */
export function lkr(amount: number) {
  const [whole, cents] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `LKR ${amount < 0 ? '-' : ''}${grouped}${cents === '00' ? '' : `.${cents}`}`;
}

export const priceOf = (p: Product) => p.effectivePrice ?? p.price;
/** Whole units that can still be sold; undefined when the server does not count stock for it. */
export const stockOf = (p: Product) => {
  const left = p.inventory?.availableQuantity;
  if (p.inStock === false) return 0;
  return left === undefined || left === null ? undefined : Math.max(0, Math.floor(left));
};
export const percentOff = (p: Product) =>
  priceOf(p) < p.price ? Math.round((1 - priceOf(p) / p.price) * 100) : 0;

export type Stage = { label: string; tone: 'ok' | 'bad' | 'busy' | 'plain' };

/** Where the order has got to, in one word or two. */
export function stageOf(o: { status: string; deliveryStatus?: string | null }): Stage {
  if (o.status === 'CANCELLED') return { label: 'Cancelled', tone: 'bad' };
  if (o.status === 'RETURNED' || o.status === 'RETURN_EXCHANGE') return { label: 'Returned', tone: 'bad' };
  if (o.status === 'DELIVERED' || o.deliveryStatus === 'DELIVERED') return { label: 'Delivered', tone: 'ok' };
  if (o.status === 'FAILED' || o.deliveryStatus === 'FAILED' || o.deliveryStatus === 'FAILED_PERMANENT') {
    return { label: 'Not delivered', tone: 'bad' };
  }
  if (o.status === 'SHIPPED' || o.deliveryStatus === 'PICKED_UP' || o.deliveryStatus === 'IN_TRANSIT') {
    return { label: 'On the way', tone: 'busy' };
  }
  if (o.status === 'PENDING') return { label: 'Order placed', tone: 'plain' };
  return { label: 'Being packed', tone: 'plain' };
}

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const formatDateTime = (date: string) => new Date(date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

/** "Dec 11", with the year only when it is not this one. */
export function shortDate(date: string) {
  const d = new Date(date);
  const same = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(same ? {} : { year: 'numeric' }) });
}

export function timeAgo(date: string) {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 365) return `${Math.floor(days / 365)}y ago`;
  if (days > 30) return `${Math.floor(days / 30)}mo ago`;
  if (days > 7) return `${Math.floor(days / 7)}w ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  return minutes > 0 ? `${minutes}m ago` : 'just now';
}

/** Many names end in the item code ("Rice cooker 1.5 ltr-302"), which only agents are shown. */
export function titleOf({ name, itemCode }: Pick<Product, 'name' | 'itemCode'>) {
  const digits = itemCode?.replace(/^[A-Za-z]+[ -]*/, '') ?? '';
  const ends = [itemCode, digits].filter((c) => c && c.length >= 3).map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return (ends.length ? name.replace(new RegExp(`\\s*[-–]\\s*(${ends.join('|')})\\s*$`, 'i'), '') : name).trim() || name;
}

/** The description may repeat the name, code and all. */
export function descriptionOf(product: Pick<Product, 'name' | 'itemCode' | 'description'>) {
  const code = product.name.trim().slice(titleOf(product).length).trim();
  const text = product.description ?? '';
  return code ? text.split(code).join('') : text;
}
