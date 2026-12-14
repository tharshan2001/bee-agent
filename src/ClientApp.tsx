'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ComponentType } from 'react';
import { seed, type Seed } from './lib/seed';
import Shell, { ProductShell } from './Shell';
import type { Product } from './lib/data';
import Logo from './ui/Logo';

/** Shows the server's picture of the shop until the app itself, which only runs in a browser, is here. */
export default function ClientApp({ seed: initial, product }: { seed: Seed; product?: Product }) {
  const path = usePathname();
  const [App, setApp] = useState<ComponentType | null>(null);

  useEffect(() => {
    Object.assign(seed, initial);
    import('./client').then((m) => setApp(() => m.default));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only what the page arrived with
  }, []);

  if (App) return <App />;
  return (
    <>
      {path === '/' && <Shell {...initial} />}
      {product && <ProductShell product={product} />}
      <div className={`splash${path === '/' || product ? ' agents-only' : ''}`}><Logo height={64} /></div>
    </>
  );
}
