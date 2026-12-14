/** A product's photos: swipe or pick a thumbnail, tap to see it full screen. */
import useEmblaCarousel from 'embla-carousel-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Product } from '../lib/data';
import { ProductImage } from './parts';

const Zoom = lazy(() => import('./Zoom'));

export default function Gallery({ product, name, leaving }: { product: Product; name: string; leaving?: boolean }) {
  const photos = product.imageUrls ?? [];
  const many = photos.length > 1;
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const thumbs = useRef<HTMLDivElement>(null);
  const [viewport, embla] = useEmblaCarousel({
    // A finger at the very edge of the screen is going back, not to the next photo.
    watchDrag: (_, event) => many && (!('touches' in event) || event.touches[0].clientX
      - (event.currentTarget as HTMLElement | null ?? document.body).getBoundingClientRect().left > 12),
  });

  useEffect(() => {
    if (!embla) return;
    const select = () => setIndex(embla.selectedScrollSnap());
    embla.on('select', select).on('reInit', select);
    return () => { embla.off('select', select).off('reInit', select); };
  }, [embla]);

  // The screen flies back into its card showing the card's own photo.
  useEffect(() => { if (leaving) embla?.scrollTo(0, true); }, [leaving, embla]);

  useEffect(() => {
    const row = thumbs.current;
    const chosen = row?.children[index] as HTMLElement | undefined;
    if (row && chosen) row.scrollTo({ left: chosen.offsetLeft - (row.clientWidth - chosen.clientWidth) / 2, behavior: 'smooth' });
  }, [index]);

  // Its own history entry, so that Back closes the photo and not the screen.
  useEffect(() => {
    if (!zoomed) return;
    const popped = () => setZoomed(false);
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, [zoomed]);

  const open = () => {
    if (!photos.length) return;
    if (!history.state?.sheet) history.pushState({ ...history.state, sheet: true }, '');
    setZoomed(true);
  };

  return (
    <>
      <div className="hero">
        <div className="slides" ref={viewport}>
          <div className="track">
            {(many ? photos : [photos[0]]).map((uri, i) => (
              <button key={uri ?? 'none'} type="button" className="slide-photo" onClick={open} tabIndex={i === index ? 0 : -1}
                aria-label={many ? `${name}, photo ${i + 1} of ${photos.length}, full screen` : `${name}, full screen`}>
                <ProductImage product={{ imageUrls: uri ? [uri] : [] }} eager={i < 2} />
              </button>
            ))}
          </div>
        </div>
        {many && <span className="of" aria-hidden="true">{index + 1} / {photos.length}</span>}
      </div>
      {many && (
        <div className="thumbs" ref={thumbs}>
          {photos.map((uri, i) => (
            <button key={uri} type="button" className="thumb" aria-label={`Show photo ${i + 1}`}
              aria-current={i === index} onClick={() => embla?.scrollTo(i)}>
              <img src={uri} alt="" loading="lazy" decoding="async" draggable={false} />
            </button>
          ))}
        </div>
      )}
      {zoomed && (
        <Suspense fallback={null}>
          <Zoom photos={photos} index={index} onView={(i) => embla?.scrollTo(i, true)} onClose={() => history.back()} />
        </Suspense>
      )}
    </>
  );
}
