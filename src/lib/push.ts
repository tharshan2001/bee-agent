/**
 * Push messages to an agent's or a customer's phone, sent by the server through Firebase. The Firebase settings are
 * public values, read when the app is built. Without them nothing about notifications is shown.
 */
import { getApps, initializeApp } from 'firebase/app';
import api from './api';
import { isIOS, isStandalone } from './util';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID,
};
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const configured = !!vapidKey && Object.values(config).every(Boolean);

/** 'install': an iPhone only allows this once the app is on the home screen. null: nothing to offer. */
export type PushState = 'on' | 'off' | 'blocked' | 'install' | null;

export function pushState(): PushState {
  if (!configured) return null;
  if (isIOS && !isStandalone()) return 'install';
  if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) return null;
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' ? 'on' : 'off';
}

async function messaging() {
  const sdk = await import('firebase/messaging');
  return { sdk, instance: sdk.getMessaging(getApps()[0] ?? initializeApp(config)) };
}

export const AGENT_DEVICE = '/agents/me/device-token';
export const SHOP_DEVICE = '/shop/me/device-token';

/** Tells the server this phone is the signed-in person's. */
async function register(path: string) {
  const { sdk, instance } = await messaging();
  const token = await sdk.getToken(instance, {
    vapidKey, serviceWorkerRegistration: await navigator.serviceWorker.ready,
  });
  await api.post(path, { fcmToken: token });
}

/** From a tap, as the browser asks. False when they say no. */
export async function enablePush(path = AGENT_DEVICE) {
  if (await Notification.requestPermission() !== 'granted') return false;
  await register(path);
  return true;
}

/** On opening, for someone who already said yes: the token can change, and signing out clears it. */
export function refreshPush(path = AGENT_DEVICE) {
  if (pushState() === 'on') register(path).catch(() => {});
}

/** Signed out: this phone stops receiving, even if the server was not reached. */
export async function disablePush() {
  if (pushState() !== 'on') return;
  try {
    const { sdk, instance } = await messaging();
    await sdk.deleteToken(instance);
  } catch { /* the server forgets it too */ }
}
