import { Package } from 'lucide-react'
import type { ProductResponse } from '@/types'

function formatPrice(amount: number): string {
  return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function getImageUrl(url: string): string {
  if (!url) return ''
  if (url.startsWith('http')) return url
  const base = import.meta.env.VITE_API_URL ?? ''
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}

interface ProductCardProps {
  product: ProductResponse
  onSelect?: () => void
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const imgUrl = product.imageUrls?.[0] ? getImageUrl(product.imageUrls[0]) : null
  const hasDiscount = product.effectivePrice != null && product.effectivePrice < product.price

  return (
    <div className="flex flex-col cursor-pointer" onClick={onSelect}>
      <div className="bg-[#f7f7f7] rounded-lg aspect-square flex items-center justify-center overflow-hidden mb-4 p-6">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.name}
            className="size-full object-contain mix-blend-multiply"
            loading="lazy"
          />
        ) : (
          <Package className="size-10 text-[#9ca3af]" />
        )}
      </div>
      <h3 className="text-[15px] font-medium text-[#374151] mb-1 leading-tight">{product.name}</h3>
      <p className="text-[14px] text-[#9ca3af] mb-2">{product.category || product.itemCode}</p>
      <div>
        {hasDiscount ? (
          <div className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-semibold text-[#111827]">
              {formatPrice(product.effectivePrice!)}
            </span>
            <span className="text-[13px] text-[#9ca3af] line-through">
              {formatPrice(product.price)}
            </span>
          </div>
        ) : (
          <p className="text-[15px] font-semibold text-[#111827]">{formatPrice(product.price)}</p>
        )}
        {hasDiscount && product.maxDiscountType && (
          <span className="text-[11px] font-medium text-red-500 uppercase">
            {product.maxDiscountType === 'PERCENTAGE' ? `${product.maxDiscountValue}% off` : `${formatPrice(product.maxDiscountValue!)} off`}
          </span>
        )}
      </div>
    </div>
  )
}
