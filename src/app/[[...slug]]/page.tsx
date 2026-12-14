/** Every address is the one app; its own navigation reads the path. The shop's first page is drawn here. */
import type { Metadata } from 'next';
import ClientApp from '../../ClientApp';
import type { Product } from '../../lib/data';
import { lkr, priceOf } from '../../lib/format';
import type { Seed } from '../../lib/seed';

/** A saved copy is served at once and refreshed behind it, at most this often. */
export const revalidate = 60;
export const generateStaticParams = () => [{ slug: [] }];

const API_URL = process.env.API_URL || 'http://localhost:8085';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, { next: { revalidate }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()).data as T;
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

/** A shared product link shows its name, price and picture in the chat it is sent to. */
export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const [first, id = ''] = (await params).slug ?? [];
  if (first !== 'product' || !/^[\w-]+$/.test(id)) return {};
  try {
    const product = await get<Product>(`/products/${id}`);
    if (product.notForSelling || product.isActive === false) return {};
    const title = product.name;
    const description = `${lkr(priceOf(product))} · eBee.lk`;
    return {
      // Pictures with a relative address are completed with the shop's public one.
      metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
      title: `${title} · eBee.lk`,
      description,
      openGraph: { title, description, siteName: 'eBee.lk', type: 'website', images: product.imageUrls?.slice(0, 1) },
    };
  } catch {
    return {};
  }
}

export default async function Page() {
  return <ClientApp seed={await catalogue()} />;
}
