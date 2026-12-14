/** Every address is the one app; its own navigation reads the path. The shop and product pages are drawn here. */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ClientApp from '../../ClientApp';
import type { Product } from '../../lib/data';
import { titleOf } from '../../lib/format';
import type { Seed } from '../../lib/seed';
import { AGENT_DESCRIPTION, AGENT_TITLE, describe, HOME_DESCRIPTION, HOME_TITLE, productData, shopData, SITE_NAME } from '../../lib/site';

/** A saved copy is served at once and refreshed behind it, at most this often. */
export const revalidate = 60;
export const generateStaticParams = () => [{ slug: [] }];

const API_URL = process.env.API_URL || 'http://localhost:8085';

/** The app's own screens besides the shop and products. Anyone's, but nothing for a search result. */
const SCREENS = new Set([
  'agent', 'agentSignIn', 'signin', 'cart', 'details', 'code', 'placed', 'address', 'orders', 'earnings', 'profile',
  'customers', 'newCustomer', 'review', 'payouts', 'alerts', 'password',
]);

type Params = { params: Promise<{ slug?: string[] }> };

class Answered extends Error {
  constructor(path: string, readonly status: number) { super(`${path}: ${status}`); }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, { next: { revalidate }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Answered(path, res.status);
  return (await res.json()).data as T;
}

/** The product at this address; null while the server cannot be asked; a "not found" page if there is none. */
async function product(id: string): Promise<Product | null> {
  if (!/^[\w-]+$/.test(id)) notFound();
  let found: Product;
  try {
    found = await get<Product>(`/products/${id}`);
  } catch (err) {
    if (err instanceof Answered && (err.status === 404 || err.status === 400)) notFound();
    return null;
  }
  if (found.notForSelling || found.isActive === false) notFound();
  return found;
}

/** What is at an address: the shop, one product, or one of the app's own screens. */
async function read({ params }: Params) {
  const [first, second, ...rest] = (await params).slug ?? [];
  if (!first) return { home: true };
  if (rest.length === 0) {
    if (first === 'product' && second) return { product: await product(second) };
    if (first === 'order' && second) return {};
    if (first === 'agent' && !second) return { agent: true };
    if (!second && SCREENS.has(first)) return {};
  }
  notFound();
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const page = await read(props);
  if (page.home) {
    return {
      title: { absolute: HOME_TITLE },
      description: HOME_DESCRIPTION,
      alternates: { canonical: '/' },
      openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, url: '/', siteName: SITE_NAME, type: 'website', locale: 'en_LK', images: '/icon-512.png' },
    };
  }
  if (page.agent) {
    return {
      title: { absolute: AGENT_TITLE },
      description: AGENT_DESCRIPTION,
      alternates: { canonical: '/agent' },
      openGraph: { title: AGENT_TITLE, description: AGENT_DESCRIPTION, url: '/agent', siteName: SITE_NAME, type: 'website', locale: 'en_LK', images: '/icon-512.png' },
    };
  }
  // A product the server could not be asked about says nothing, so an outage does not drop it from search.
  if (page.product === null) return {};
  if (!page.product) return { robots: { index: false, follow: true } };
  const { imageUrls } = page.product;
  const name = titleOf(page.product);
  const description = describe(page.product);
  const url = `/product/${page.product.id}`;
  const images = imageUrls?.slice(0, 1);
  return {
    title: name,
    description,
    alternates: { canonical: url },
    openGraph: { title: name, description, url, siteName: SITE_NAME, type: 'website', locale: 'en_LK', images },
    twitter: { card: 'summary_large_image', title: name, description, images },
  };
}

/** Without the server the app still opens, and asks for the products itself. */
async function catalogue(): Promise<Seed> {
  try {
    const [page, offers, categories] = await Promise.all([
      get<{ products: Product[] }>('/products/shop?page=0&size=24'),
      get<{ products: Product[] }>('/products/shop?page=0&size=1&offers=true'),
      get<{ name: string; productCount?: number }[]>('/categories'),
    ]);
    return {
      products: page.products.filter((p) => !p.notForSelling),
      categories: categories.filter((c) => c.productCount !== 0).map((c) => c.name),
      hasOffers: offers.products.length > 0,
    };
  } catch {
    return { products: [], categories: [], hasOffers: false };
  }
}

export default async function Page(props: Params) {
  const page = await read(props);
  const data = page.home ? shopData : page.product ? productData(page.product) : null;
  return (
    <>
      {data && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
      )}
      <ClientApp seed={await catalogue()} product={page.product ?? undefined} />
    </>
  );
}
