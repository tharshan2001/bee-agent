/** Every address is the one app; its own navigation reads the path. */
import { notFound } from 'next/navigation';
import ClientApp from '../../ClientApp';

export const generateStaticParams = () => [{ slug: [] }];

const SCREENS = new Set([
  'agent', 'cart', 'orders', 'earnings', 'profile', 'customers', 'newCustomer', 'review', 'placed', 'payouts', 'alerts', 'password',
]);

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const [first, second, ...rest] = (await params).slug ?? [];
  const known = !first || (rest.length === 0 && (second ? first === 'product' || first === 'order' : SCREENS.has(first)));
  if (!known) notFound();
  return <ClientApp />;
}
