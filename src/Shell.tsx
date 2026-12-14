/** The shop as the server draws it: the same picture as the Shop screen, before anything can be tapped. */
import { HiOutlineCube, HiOutlineMagnifyingGlass, HiOutlineShoppingCart, HiOutlineUser } from 'react-icons/hi2';
import { lkr, percentOff, priceOf, stockOf } from './lib/format';
import type { Seed } from './lib/seed';
import type { Product } from './lib/data';
import Logo from './ui/Logo';

export default function Shell({ products, categories, hasOffers }: Seed) {
  return (
    <div className="screen clip shell">
      <h1 className="sr-only">eBee.lk online shop</h1>
      <header className="over">
        <div className="pad">
          <div className="head">
            <Logo />
            <span className="bell"><HiOutlineUser size={22} /></span>
          </div>
          <div className="search"><HiOutlineMagnifyingGlass size={20} /><input placeholder="Search products" aria-label="Search products" readOnly /></div>
        </div>
        <div className="chips">
          {['All', ...(hasOffers ? ['Offers'] : []), ...categories].map((c, i) => (
            <span key={c} className="chip" aria-selected={i === 0}>{c}</span>
          ))}
        </div>
      </header>
      <div className="scroll">
        <div className="grid">
          {products.slice(0, 8).map((p, i) => {
            const stock = stockOf(p);
            const off = percentOff(p);
            return (
              <div key={p.id} className="card">
                <div className="card-top">
                  <span className={`card-picture${stock === 0 ? ' out' : ''}`}>
                    <span className="picture">
                      {p.imageUrls?.[0]
                        ? <img src={p.imageUrls[0]} alt="" className="ready" loading={i < 4 ? 'eager' : 'lazy'} fetchPriority={i < 2 ? 'high' : 'auto'} />
                        : <HiOutlineCube size={40} />}
                    </span>
                  </span>
                  {off > 0 && <span className="off">−{off}%</span>}
                  {stock !== 0 && <span className="add"><HiOutlineShoppingCart size={22} /></span>}
                </div>
                <p className="price">{lkr(priceOf(p))}{off > 0 && <s className="was">{lkr(p.price)}</s>}</p>
                <p className="name">{p.name}</p>
                {stock === 0 ? <p className="low">Out of stock</p>
                  : stock !== undefined && stock < 10 ? <p className="low">Only {stock} left</p> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A product as the server draws it, so its name, price and words are in the page itself. */
export function ProductShell({ product }: { product: Product }) {
  const off = percentOff(product);
  return (
    <div className="screen shell">
      <div className="scroll pad">
        <a href="/" aria-label="eBee.lk shop"><Logo /></a>
        <span className="picture">
          {product.imageUrls?.[0] && <img src={product.imageUrls[0]} alt={product.name} className="ready" fetchPriority="high" />}
        </span>
        <h1 className="name">{product.name}</h1>
        <p className="price">{lkr(priceOf(product))}{off > 0 && <s className="was">{lkr(product.price)}</s>}</p>
        {product.inStock === false && <p className="low">Out of stock</p>}
        {product.description && <p className="muted">{product.description}</p>}
      </div>
    </div>
  );
}
