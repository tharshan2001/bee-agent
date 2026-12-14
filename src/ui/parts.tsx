/** Pieces about products and orders. */
import { useState } from 'react';
import { HiOutlineCube, HiOutlineMinus, HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi2';
import type { Product } from '../lib/data';
import type { Stage } from '../lib/format';
import { toast } from '../stores/toast';

export function ProductImage({ product, size, eager }: {
  product: Pick<Product, 'imageUrls'>; size?: number; eager?: boolean;
}) {
  const uri = product.imageUrls?.[0];
  const [ready, setReady] = useState(false);
  return (
    <span className={`picture${size ? ' small' : ''}`} style={size ? { width: size, height: size } : undefined}>
      {uri ? (
        <img src={uri} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} draggable={false}
          className={eager || ready ? 'ready' : ''} onLoad={() => setReady(true)} />
      ) : <HiOutlineCube size={size ? 24 : 40} />}
    </span>
  );
}

/** − n + */
export function Stepper({ qty, onChange, name, max }: {
  qty: number; onChange: (n: number) => void; name: string; max?: number;
}) {
  const full = max !== undefined && qty >= max;
  return (
    <span className="stepper">
      <button type="button" onClick={() => onChange(qty - 1)} aria-label={qty === 1 ? `Remove ${name}` : `One less ${name}`}>
        {qty === 1 ? <HiOutlineTrash size={18} /> : <HiOutlineMinus size={18} />}
      </button>
      <span className="qty">{qty}</span>
      <button type="button" className={full ? 'dim' : ''} aria-label={`One more ${name}`}
        onClick={() => (full ? toast.info(`Only ${max} in stock`) : onChange(qty + 1))}>
        <HiOutlinePlus size={18} />
      </button>
    </span>
  );
}

/** The stage as one coloured word. */
export const Status = ({ stage, pill }: { stage: Stage; pill?: boolean }) =>
  <span className={`${pill ? 'pill' : 'status'} ${stage.tone}`}>{stage.label}</span>;
