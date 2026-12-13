import type { Product } from './data';

export interface Seed { products: Product[]; categories: string[]; hasOffers: boolean }

/** What the page arrived with, so the app starts from what is already on screen. */
export const seed: Seed = { products: [], categories: [], hasOffers: false };
