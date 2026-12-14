/** What search engines and link previews are told about the shop. */
import { descriptionOf, lkr, priceOf, titleOf } from './format';
import type { Product } from './data';

export const SITE_URL = (process.env.SITE_URL || 'https://buy.ebee.lk').replace(/\/$/, '');
export const SITE_NAME = 'eBee.lk';
export const HOME_TITLE = 'eBee.lk online shop, cash on delivery in the North and East';
export const HOME_DESCRIPTION = 'Order from eBee.lk, paid on delivery in the North and East.';
export const AGENT_TITLE = 'eBee.lk agent sign in';
export const AGENT_DESCRIPTION = 'Sign in to order for your customers, follow their orders and see your commission and payouts.';

/** The product's own words when it has some, otherwise what a buyer needs to know. */
export function describe(product: Product) {
  const own = descriptionOf(product).replace(/\s+/g, ' ').trim();
  const text = own && own.toLowerCase() !== product.name.trim().toLowerCase()
    ? own
    : `${titleOf(product)} for ${lkr(priceOf(product))}. Cash on delivery in the North and East of Sri Lanka.`;
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
}

export function productData(product: Product) {
  const url = `${SITE_URL}/product/${product.id}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: titleOf(product),
      description: describe(product),
      image: product.imageUrls?.map((src) => new URL(src, SITE_URL).href),
      category: product.category,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'LKR',
        price: priceOf(product),
        availability: `https://schema.org/${product.inStock === false ? 'OutOfStock' : 'InStock'}`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: titleOf(product), item: url },
      ],
    },
  ];
}

export const shopData = [
  { '@context': 'https://schema.org', '@type': 'OnlineStore', name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/icon-512.png`, description: HOME_DESCRIPTION },
  { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` },
];
