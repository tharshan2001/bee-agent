import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

/** Always the app's own address, so the refresh cookie travels with it. */
export const BASE = '/api';

const api = axios.create({ baseURL: BASE, timeout: 15000, withCredentials: true });

/** The access token lives only in memory. What survives a restart is the server's HttpOnly cookie. */
let accessToken: string | null = null;
export const setToken = (token: string | null) => { accessToken = token; };
export const getToken = () => accessToken;

export interface Session {
  token: string;
  role?: string;
  userId?: string;
  mustChangePassword?: boolean;
}

let expired: () => void = () => {};
export const onSessionExpired = (listener: () => void) => { expired = listener; };

/** The server said no to the refresh cookie. A network or server error says nothing about it. */
export function isSessionRejected(error: unknown) {
  const status = (error as AxiosError)?.response?.status;
  return status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
}

let pending: Promise<Session> | null = null;

/** One refresh at a time, across tabs too: the server replaces the cookie each time. */
export function refresh(): Promise<Session> {
  const ask = async () => {
    const res = await axios.post(`${BASE}/auth/refresh`, undefined, { withCredentials: true, timeout: 15000 });
    const session = res.data?.data as Session;
    accessToken = session.token;
    return session;
  };
  pending ??= (navigator.locks ? navigator.locks.request('ebee-refresh', ask) : ask())
    .finally(() => { pending = null; });
  return pending;
}

const OPEN = ['/auth/login', '/auth/refresh', '/auth/forgot-password', '/auth/verify-otp', '/auth/reset-password'];

/** The customer's side signs in with its own cookie and never with the staff token. */
const isOpen = (url = '') => OPEN.includes(url) || url.startsWith('/shop/');

api.interceptors.request.use((config) => {
  if (accessToken && !isOpen(config.url)) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as InternalAxiosRequestConfig & { retried?: boolean };
  // A 401 from signing in is the answer (wrong password), not an expired session.
  if (error.response?.status === 401 && !request.retried && !isOpen(request.url)) {
    request.retried = true;
    try {
      await refresh();
    } catch (refused) {
      if (isSessionRejected(refused)) expired();
      throw refused;
    }
    return api(request);
  }
  const message = String((error.response?.data as { message?: string })?.message ?? '').toLowerCase();
  if (error.response?.status === 400 && message.includes('suspended')) expired();
  throw error;
});

export default api;
