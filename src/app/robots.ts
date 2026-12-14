import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Products stay open: pages are read with the app running. Private screens say "noindex" themselves.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/auth/', '/api/shop/'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
