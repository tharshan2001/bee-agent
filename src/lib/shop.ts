/** The public shop's calls. A customer is known by the server's HttpOnly cookie alone. */
import api from './api';

export interface Me { phone: string; name: string | null; district: string | null; address: string | null }
export interface Details { name: string; district: string; address: string }
export interface ShopOrder {
  id: string;
  orderNumber: string;
  status: string;
  deliveryStatus?: string | null;
  totalAmount: number;
  createdAt: string;
  items: { productId: string; name: string; quantity: number; unitPrice: number; subtotal: number }[];
}

/** Where the business delivers. */
export const DISTRICTS = ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya', 'Trincomalee', 'Batticaloa', 'Ampara'];

const data = <T>(res: { data?: { data?: unknown } }) => res.data?.data as T;

export const sendCode = (phone: string) => api.post('/shop/auth/code', { phone });
export const verifyCode = async (phone: string, code: string) => data<Me>(await api.post('/shop/auth/verify', { phone, code }));
export const signOutCustomer = () => api.post('/shop/auth/sign-out');
export const fetchShopMe = async () => data<Me>(await api.get('/shop/me'));
export const saveDetails = async (details: Details) => data<Me>(await api.put('/shop/me', details));
export const placeShopOrder = async (details: Details, items: { itemCode: string; quantity: number }[]) =>
  data<ShopOrder>(await api.post('/shop/orders', { details, items }));
export const fetchShopOrders = async () => data<ShopOrder[]>(await api.get('/shop/orders'));
export const fetchShopOrder = async (id: string) => data<ShopOrder>(await api.get(`/shop/orders/${id}`));

/** "+94 77 123 4567" → "0771234567". */
export const localPhone = (text: string) => text.replace(/[\s-]/g, '').replace(/^(\+94|94)(?=\d{9}$)/, '0');
