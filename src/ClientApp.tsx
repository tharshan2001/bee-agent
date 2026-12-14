'use client';
import { useEffect, useState, type ComponentType } from 'react';
import Logo from './ui/Logo';

/** The app only runs in a browser; the bee shows until it is here. */
export default function ClientApp() {
  const [App, setApp] = useState<ComponentType | null>(null);
  useEffect(() => { import('./client').then((m) => setApp(() => m.default)); }, []);
  return App ? <App /> : <div className="splash"><Logo height={64} /></div>;
}
