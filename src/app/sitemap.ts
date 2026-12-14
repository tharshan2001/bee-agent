/** The shop and every product on sale, for search engines. */
import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import type { Product } from '../lib/data';
import { SITE_URL } from '../lib/site';

const API_URL = process.env.API_URL || 'http://localhost:8085';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Made when asked for: the products are not there while the app is being built. The answers are kept an hour.
  await connection();
  const pages: MetadataRoute.Sitemap = [{ url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 }, { url: `${SITE_URL}/agent`, changeFrequency: 'monthly', priority: 0.5 }];
  for (let page = 0; page < 100; page++) {
    const res = await fetch(`${API_URL}/api/products/shop?page=${page}&size=200`, {
      next: { revalidate: 3600 }, signal: AbortSignal.timeout(15000),
    });
    // A part of the list would tell search engines the rest is gone, so fail instead.
    if (!res.ok) throw new Error(`products: ${res.status}`);
    const { products, hasMore } = (await res.json()).data as { products: (Product & { updatedAt?: string })[]; hasMore: boolean };
    for (const p of products) {
      if (p.notForSelling) continue;
      pages.push({
        url: `${SITE_URL}/product/${p.id}`,
        lastModified: p.updatedAt?.slice(0, 10),
        images: p.imageUrls?.slice(0, 1).map((src) => new URL(src, SITE_URL).href),
      });
    }
    if (!hasMore) break;
  }
  return pages;
}
