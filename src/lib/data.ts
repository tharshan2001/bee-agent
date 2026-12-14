import api from './api';

export interface Product {
  id: string;
  name: string;
  itemCode: string;
  description?: string;
  category?: string;
  brand?: string | null;
  price: number;
  effectivePrice?: number;
  imageUrls?: string[];
  inStock?: boolean;
  isActive?: boolean;
  notForSelling?: boolean;
  inventory?: { availableQuantity?: number; isLowStock?: boolean } | null;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  address?: { city?: string; district?: string } | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName?: string;
  customerPhone?: string;
  totalAmount: number;
  status: string;
  deliveryStatus?: string;
  deliveryFailureReason?: string;
  createdAt: string;
  items?: { id: string; productId: string; productName: string; salesUnitName?: string; quantity: number; unitPrice: number; subtotal: number }[];
}

export interface Commission {
  id: string;
  paidAt?: string;
  /** The payout statement it is on, once the office has made one. */
  payoutId?: string;
  orderId?: string;
  orderNumber: string;
  commissionAmount: number;
  status: string;
  createdAt: string;
}

export interface Payout { id: string; totalAmount: number; status: string; paidAt?: string; createdAt: string }

export interface AgentProfile {
  agentCode: string;
  firstName: string;
  lastName: string;
  locationName?: string;
  city?: string;
}

export interface Preview {
  total: number;
  taxTotal: number;
  lines: { unitPrice: number; subtotal: number }[];
  shortages: { productName: string; requested: number; available: number }[];
}

export interface Alert {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  referenceId?: string;
  referenceType?: string;
}

export type Payment = 'COD' | 'CREDIT';
export type Cart = Record<string, number>;

const data = <T>(res: { data?: { data?: unknown } }) => res.data?.data as T;

const PAGE = 24;

/** One screenful or so of the catalogue, filtered by the server. */
export async function fetchProductPage(page: number, filter: { category?: string; search?: string; offers?: boolean }) {
  const res = data<{ products: Product[]; hasMore: boolean }>(await api.get('/products/shop', {
    params: { page, size: PAGE, category: filter.category, search: filter.search || undefined, offers: filter.offers || undefined },
  }));
  return { products: res.products.filter((p) => !p.notForSelling), hasMore: res.hasMore };
}

export const fetchProduct = async (id: string) => data<Product>(await api.get(`/products/${id}`));
export const fetchCategories = async () => data<{ id: string; name: string; productCount?: number }[]>(await api.get('/categories'));

export const fetchCustomers = async (search: string) =>
  data<{ content: Customer[] }>(await api.get('/customers', { params: { search: search || undefined, size: 50 } })).content;

export const createCustomer = async (body: {
  firstName: string; lastName: string; phoneNumber: string;
  address: { street: string; city: string; district: string; postalCode: string };
}) => data<Customer>(await api.post('/customers', body));

const lines = (cart: Cart, products: Product[]) =>
  products.filter((p) => cart[p.id]).map((p) => ({ productItemCode: p.itemCode, quantity: cart[p.id] }));

export const previewOrder = async (cart: Cart, products: Product[], phone: string) =>
  data<Preview>(await api.post('/orders/preview', { customerPhoneNumber: phone, items: lines(cart, products) }));

export const placeOrder = async (cart: Cart, products: Product[], phone: string, paymentMethod: Payment, notes: string) =>
  data<Order>(await api.post('/orders', {
    customerPhoneNumber: phone, paymentMethod, notes: notes.trim() || undefined, items: lines(cart, products),
  }));

/** Photos for the products on an order. One that cannot be loaded just has no photo. */
export async function fetchPhotos(ids: string[]) {
  const found = await Promise.allSettled([...new Set(ids)].map(fetchProduct));
  return Object.fromEntries(found.flatMap((r) => (r.status === 'fulfilled' ? [[r.value.id, r.value.imageUrls?.[0]]] : [])));
}

const newest = <T extends { createdAt: string }>(list: T[]) =>
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

/** All of them, newest first, so that a search finds old ones too. */
export const fetchOrders = async () => newest(data<Order[]>(await api.get('/orders/my')));
export const fetchOrder = async (id: string) => data<Order>(await api.get(`/orders/${id}`));
/** All of them, not a page: what is still owed is added up from this. */
export const fetchCommissions = async () => newest(data<Commission[]>(await api.get('/commissions/my')));
export const fetchPayouts = async () => data<Payout[]>(await api.get('/payouts/my'));
export const fetchMe = async () => data<AgentProfile>(await api.get('/agents/me'));

export const fetchAlerts = async () =>
  data<{ content?: Alert[] }>(await api.get('/alerts', { params: { size: 50 } })).content ?? [];
export const fetchUnread = async () => data<{ count?: number }>(await api.get('/alerts/unread-count')).count ?? 0;
export const readAlert = (id: string) => api.patch(`/alerts/${id}/read`);
export const readAllAlerts = () => api.patch('/alerts/read-all');
