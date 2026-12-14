/** The catalogue, one product, and the cart. */
import { memo, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IoLogoWhatsapp } from 'react-icons/io5';
import { HiOutlineArrowPath, HiOutlineArrowUturnLeft, HiOutlineBell, HiOutlineCheck, HiOutlineMagnifyingGlass, HiOutlineShoppingCart, HiOutlineUser, HiXCircle } from 'react-icons/hi2';
import type { Product } from '../lib/data';
import { lkr, percentOff, descriptionOf, priceOf, stockOf, titleOf } from '../lib/format';
import { reducedMotion } from '../lib/util';
import { shortName, useCategories, useHeight, useHideOnScroll, useLoad, useProducts } from '../hooks';
import { useAgent } from '../stores/agent';
import { useAuth } from '../stores/auth';
import { useCustomer } from '../stores/customer';
import { back, popToTabs, push, setTab, useNav, type Routes } from '../nav/nav';
import { DURATION, EASE, LayerContext, useFocused } from '../nav/context';
import Screen, { Scroller, Waiting } from '../ui/Screen';
import { fetchProduct } from '../lib/data';
import { toast } from '../stores/toast';
import Gallery from '../ui/Gallery';
import Logo from '../ui/Logo';
import Mascot from '../ui/Mascot';
import { Button, Link, Notice, Spinner } from '../ui/controls';
import { ProductImage, Stepper } from '../ui/parts';

const ALL = 'All';
const OFFERS = 'Offers';

const Price = ({ product }: { product: Product }) => (
  <>
    {lkr(priceOf(product))}
    {percentOff(product) > 0 && <s className="was">{lkr(product.price)}</s>}
  </>
);

/** Redrawn only when its own product or quantity changes, so a tap does not redraw the list. */
const Card = memo(function Card({ product, qty, first }: { product: Product; qty: number; first?: boolean }) {
  const setQty = useAgent((s) => s.setQty);
  const stock = stockOf(product);
  const off = percentOff(product);
  const title = titleOf(product);
  const staff = useAuth((s) => s.status === 'in');

  return (
    <div className="card">
      <div className="card-top">
        <button className={`card-picture${stock === 0 ? ' out' : ''}`} aria-label={title}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            push('product', { product, from: { x: box.x, y: box.y, w: box.width } });
          }}>
          <ProductImage product={product} eager={first} />
        </button>
        {off > 0 && <span className="off">−{off}%</span>}
        {stock !== 0 && (qty > 0 ? (
          <button className="add added" onClick={() => setQty(product, 0)} aria-label={`${title} is in the cart. Remove`}>
            <HiOutlineCheck size={18} />
          </button>
        ) : (
          <button className="add" onClick={() => setQty(product, 1)} aria-label={`Add ${title}`}>
            <HiOutlineShoppingCart size={22} />
          </button>
        ))}
      </div>
      <p className="price"><Price product={product} /></p>
      <p className="name">{title}</p>
      {staff && <p className="code">{product.itemCode}</p>}
      {stock === 0 ? <p className="low">Out of stock</p>
        : stock !== undefined && stock < 10 ? <p className="low">Only {stock} left</p> : null}
    </div>
  );
});

/** Signed in, the cart is a tab; a visitor's opens over the shop. */
function openCart() {
  if (useAuth.getState().status === 'in' || useCustomer.getState().me) return popToTabs(() => setTab('cart'));
  // Came from the cart: go back to it rather than opening a second one.
  const open = useNav.getState().stack.filter((e) => !e.leaving);
  if (open[open.length - 2]?.route.name === 'cart') back();
  else push('cart');
}

/** A product someone was sent the link to. */
export function SharedProduct({ id }: Routes['item']) {
  // A link to a product that is gone says so, like one that is no longer sold.
  const { data, error, reload } = useLoad(() => fetchProduct(id).catch((err) => {
    if (err?.response?.status === 404 || err?.response?.status === 400) return { notForSelling: true } as Product;
    throw err;
  }));
  if (!data) return <Waiting back="eBee.lk" error={error} onRetry={reload} />;
  if (data.notForSelling || data.isActive === false) {
    return <Screen back="eBee.lk"><Notice mood="sleepy" sub="This product is not available." /></Screen>;
  }
  return <ProductScreen product={data} title="eBee.lk" />;
}

function CartBar() {
  const count = useAgent((s) => s.count);
  const total = useAgent((s) => s.total);
  if (count === 0) return null;
  return (
    <div className="footer">
      <button className="cartbar" onClick={openCart}>
        <span>View cart · {count}</span><span>{lkr(total)}</span>
      </button>
    </div>
  );
}

export function Shop() {
  const version = useAgent((s) => s.version);
  const unread = useAgent((s) => s.unread);
  const cart = useAgent((s) => s.cart);
  const staff = useAuth((s) => s.status === 'in');
  const customer = useCustomer((s) => !!s.me);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(ALL);
  const [headerRef, headerHeight] = useHeight();
  const { hidden, onScroll, show } = useHideOnScroll(headerHeight);
  const list = useRef<HTMLDivElement>(null);

  const { categories, hasOffers } = useCategories(version);
  const offers = category === OFFERS;
  const { products, loading, error, stale, more, loadMore, refresh } = useProducts(
    { category: category === ALL || offers ? undefined : category, offers, search: search.trim() }, version,
  );
  const chips = [ALL, ...(hasOffers ? [OFFERS] : []), ...categories];

  // A different list starts at the top, with the whole header.
  useEffect(() => { list.current?.parentElement?.scrollTo(0, 0); show(); }, [category, search, show]);

  const near = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight < el.clientHeight * 2.5;
  // A short first page leaves nothing to scroll, so ask for the next one straight away.
  useEffect(() => {
    const el = list.current?.parentElement;
    if (el && el.clientHeight > 0 && near(el)) loadMore();
  }, [products, loadMore]);

  return (
    <div className="screen clip">
      <Scroller onRefresh={refresh} spinnerTop={headerHeight} style={{ paddingTop: headerHeight }}
        onScroll={(el) => { onScroll(el); if (near(el)) loadMore(); }}>
        <div ref={list} className="grid">
          {products.map((p, i) => <Card key={p.id} product={p} qty={cart[p.id] ?? 0} first={i < 4} />)}
        </div>
        {products.length === 0 && (loading ? <div className="wait"><Spinner /></div>
          : error ? <Link title={`${error}. Try again`} icon={HiOutlineArrowPath} onClick={refresh} />
            : <Notice mood="thinking" height={130} sub={search.trim() ? `No products match “${search.trim()}”.` : 'No products yet.'} />)}
        {more && <div className="wait"><Spinner /></div>}
        {error && products.length > 0 && <Link title="Load more" icon={HiOutlineArrowPath} onClick={loadMore} />}
      </Scroller>

      <header ref={headerRef} className={`over${hidden ? ' gone' : ''}`} onFocus={show}>
        <div className="pad">
          <div className="head">
            <Logo />
            {staff ? (
              <button className="bell" onClick={() => push('alerts')} aria-label={unread > 0 ? `Alerts, ${unread} new` : 'Alerts'}>
                <HiOutlineBell size={22} />
                {unread > 0 && <span className="dot" />}
              </button>
            ) : !customer && (
              <button className="bell" onClick={() => push('signin')} aria-label="Sign in">
                <HiOutlineUser size={22} />
              </button>
            )}
          </div>
          {stale && <p className="stale">Offline. Prices and stock may be out of date.</p>}
          <div className="search">
            <HiOutlineMagnifyingGlass size={20} />
            <input type="search" enterKeyHint="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products" aria-label="Search products" />
            {search && <button onClick={() => setSearch('')} aria-label="Clear search"><HiXCircle size={20} /></button>}
          </div>
        </div>
        <div className="chips" role="tablist">
          {chips.map((c) => (
            <button key={c} role="tab" className="chip" aria-selected={category === c} aria-label={c}
              onClick={() => setCategory(c)}>{shortName(c, categories)}</button>
          ))}
        </div>
      </header>
      <CartBar />
    </div>
  );
}

export function ProductScreen({ product: opened, from, title = 'Product' }: Routes['product'] & { title?: string }) {
  const product = useAgent((s) => s.products.find((p) => p.id === opened.id)) ?? opened;
  const qty = useAgent((s) => s.cart[opened.id]) ?? 0;
  const setQty = useAgent((s) => s.setQty);
  const focused = useFocused();
  const { leaving, animate, done } = useContext(LayerContext);
  const root = useRef<HTMLDivElement>(null);

  // The picture grows out of the card it was tapped on, and goes back into that same card.
  const fly = (out: boolean) => {
    const screen = root.current!;
    const picture = screen.querySelector<HTMLElement>('.hero')!;
    const box = picture.getBoundingClientRect();
    const scrolled = screen.querySelector('.scroll')!.scrollTop;
    const away = {
      transform: `translate(${from!.x - box.x}px, ${from!.y - box.y}px) scale(${from!.w / box.width})`,
    };
    const timing: KeyframeAnimationOptions = {
      duration: reducedMotion() ? 0 : out ? 260 : DURATION + 20, easing: EASE, fill: out ? 'forwards' : 'backwards',
    };
    const frames = (a: Keyframe, b: Keyframe) => (out ? [b, a] : [a, b]);
    screen.querySelectorAll('.veil, .thumbs, .rest, .backrow, .footer').forEach((el) => {
      el.animate(frames({ opacity: 0 }, { opacity: 1 }), timing);
    });
    // Scrolled away, the picture has nowhere to fly from, so it only fades.
    return picture.animate(
      scrolled > box.height * 0.5 ? frames({ opacity: 0 }, { opacity: 1 }) : frames(away, { transform: 'none' }),
      timing,
    );
  };

  // Once on the way in, and once on the way out.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (from && animate) fly(false); }, []);
  useLayoutEffect(() => {
    if (!leaving || !from) return;
    fly(true).onfinish = done;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  const stock = stockOf(product);
  const staff = useAuth((s) => s.status === 'in');
  const share = () => window.open(
    `https://wa.me/?text=${encodeURIComponent(`${titleOf(product)}\n${lkr(priceOf(product))}\n${location.origin}/product/${product.id}`)}`,
    '_blank', 'noopener',
  );
  const count = useAgent((s) => s.count);
  const customer = useAgent((s) => s.customer);
  const add = () => {
    if (stock !== undefined && qty >= stock) toast.info(`Only ${stock} in stock`);
    else setQty(product, qty + 1);
  };
  const buy = () => {
    if (!qty) setQty(product, 1);
    if (!staff) push('details');
    else if (customer) push('review');
    else push('customers', { picking: true });
  };

  const footer = stock === 0 ? <Button title="Out of stock" disabled /> : (
    <div className="buy">
      <Button title="Buy now" onClick={buy} />
      <button type="button" className="addsmall" onClick={add} aria-label="Add to cart">
        <HiOutlineShoppingCart size={24} />
        {count > 0 && <i className="badge" aria-hidden="true">{count}</i>}
      </button>
    </div>
  );

  return (
    <div ref={root} className="flight" inert={!focused}>
      <div className="veil" />
      <Screen back={title} footer={footer}>
        <Gallery product={product} name={titleOf(product)} leaving={leaving} />
        <div className="rest">
          <h2 className="product-name">{titleOf(product)}</h2>
          <p className="product-price"><Price product={product} /></p>
          {staff && <p className="itemcode">Item code <b>{product.itemCode}</b></p>}
          {stock !== undefined && <p className="muted">{stock === 0 ? 'Out of stock' : `${stock} in stock`}</p>}
          {stock === 0 && <Mascot mood="surprised" height={92} />}
          {qty > 0 && (
            <button type="button" className="incart" onClick={openCart}><span>{qty} in your cart</span><span>View cart</span></button>
          )}
          {product.description && <p className="description">{descriptionOf(product)}</p>}
          <dl className="facts">
            {product.brand && <><dt>Brand</dt><dd>{product.brand}</dd></>}
            {product.category && <><dt>Category</dt><dd>{product.category}</dd></>}
          </dl>
          <Link title="Share on WhatsApp" icon={IoLogoWhatsapp} onClick={share} />
        </div>
      </Screen>
    </div>
  );
}

export function CartScreen({ stacked }: { stacked?: boolean } = {}) {
  const { products, cart, count, total, setQty, customer } = useAgent();
  const [removed, setRemoved] = useState<Product | null>(null);
  const pick = () => push('customers', { picking: true });
  const staff = useAuth((s) => s.status === 'in');

  return (
    <Screen back={stacked ? 'Cart' : undefined} footer={count === 0 ? null : !staff ? <Button title="Place order" onClick={() => push('details')} />
      : !customer ? <Button title="Choose customer" onClick={pick} /> : (
      <>
        <Button title={`Order for ${customer.firstName}`} onClick={() => push('review')} />
        <Link title="Change customer" onClick={pick} />
      </>
    )}>
      {!stacked && <h1 className="big">Cart</h1>}
      {count === 0 && <Notice mood="sleepy" sub="Your cart is empty." />}
      {products.map((p) => (
        <div key={p.id} className="line">
          <button type="button" className="line-open" onClick={() => push('product', { product: p })}>
            <ProductImage product={p} size={56} />
            <span className="grow">
              <span className="line-name">{titleOf(p)}</span>
              {staff && <span className="code">{p.itemCode}</span>}
              <span className="price">{lkr(priceOf(p) * cart[p.id])}</span>
            </span>
          </button>
          <Stepper qty={cart[p.id]} max={stockOf(p)} name={titleOf(p)}
            onChange={(n) => { if (n === 0) setRemoved(p); setQty(p, n); }} />
        </div>
      ))}
      {removed && !cart[removed.id] && (
        <Link title={`Undo removing ${titleOf(removed)}`} icon={HiOutlineArrowUturnLeft} onClick={() => setQty(removed, 1)} />
      )}
      {count > 0 && <div className="total"><span className="muted">Total</span><strong className="amount">{lkr(total)}</strong></div>}
    </Screen>
  );
}
