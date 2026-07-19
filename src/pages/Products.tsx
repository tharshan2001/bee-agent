import { useEffect, useState, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, ShoppingBag, X, Loader2, Package, AlertCircle } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { ProductCard } from '@/components/ProductCard'
import { productService } from '@/services/productService'
import type { ProductResponse, Category, PageResponse } from '@/types'

function formatPrice(amount: number): string {
  return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function getImageUrl(url: string): string {
  if (!url) return ''
  if (url.startsWith('http')) return url
  const base = import.meta.env.VITE_API_URL ?? ''
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}

function PriceDisplay({ product }: { product: ProductResponse }) {
  const hasDiscount = product.effectivePrice != null && product.effectivePrice < product.price
  return (
    <div className="space-y-0.5">
      {hasDiscount ? (
        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-bold text-destructive">
            {formatPrice(product.effectivePrice!)}
          </span>
          <span className="text-xs text-muted-foreground line-through">
            {formatPrice(product.price)}
          </span>
        </div>
      ) : (
        <span className="text-base font-bold text-ink">{formatPrice(product.price)}</span>
      )}
      {hasDiscount && product.maxDiscountType && (
        <span className="text-[10px] font-medium text-destructive uppercase">
          {product.maxDiscountType === 'PERCENTAGE' ? `${product.maxDiscountValue}% off` : `${formatPrice(product.maxDiscountValue!)} off`}
        </span>
      )}
    </div>
  )
}

function ProductDetail({ product, open, onClose }: { product: ProductResponse | null; open: boolean; onClose: () => void }) {
  const [selectedImage, setSelectedImage] = useState(0)

  useEffect(() => {
    if (open) setSelectedImage(0)
  }, [open])

  if (!product) return null

  const images = product.imageUrls ?? []

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">{product.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {images.length > 0 && (
            <div className="space-y-2">
              <div className="aspect-video rounded-lg bg-surface-soft overflow-hidden">
                <img
                  src={getImageUrl(images[selectedImage])}
                  alt={product.name}
                  className="size-full object-contain"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={cn(
                        'size-14 shrink-0 rounded-md overflow-hidden border-2 transition-colors',
                        i === selectedImage ? 'border-primary' : 'border-transparent hover:border-hairline',
                      )}
                    >
                      <img
                        src={getImageUrl(url)}
                        alt=""
                        className="size-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 rounded-lg bg-surface p-3">
              <p className="text-xs text-body">Price</p>
              <PriceDisplay product={product} />
            </div>
            <div className="space-y-1 rounded-lg bg-surface p-3">
              <p className="text-xs text-body">Category</p>
              <p className="text-sm font-medium text-ink">{product.category || '—'}</p>
            </div>
            {product.inventory && (
              <div className="space-y-1 rounded-lg bg-surface p-3">
                <p className="text-xs text-body">Stock</p>
                <p className="text-sm font-medium text-ink">{product.inventory.availableQuantity} available</p>
                {product.inventory.isLowStock && (
                  <p className="text-[10px] text-destructive">Low stock (reorder at {product.inventory.reorderLevel})</p>
                )}
              </div>
            )}
            {product.costPrice > 0 && (
              <div className="space-y-1 rounded-lg bg-surface p-3">
                <p className="text-xs text-body">Cost price</p>
                <p className="text-sm font-medium text-ink">{formatPrice(product.costPrice)}</p>
              </div>
            )}
          </div>

          {product.description && (
            <>
              <Separator />
              <div>
                <p className="text-xs font-medium text-body mb-1">Description</p>
                <p className="text-sm text-ink leading-relaxed">{product.description}</p>
              </div>
            </>
          )}

          <Separator />
          <div className="flex items-center justify-between text-xs text-body">
            <span>Code: {product.itemCode}</span>
            <span>ID: {product.id.slice(0, 8)}...</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const PAGE_SIZE = 20

export default function Products() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const initialCategory = searchParams.get('category') ?? ''

  const [products, setProducts] = useState<ProductResponse[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [search, setSearch] = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<ProductResponse | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    productService.getCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 300)
    return () => clearTimeout(searchTimer.current)
  }, [search])

  const fetchProducts = useCallback(async (pageNum: number, append: boolean) => {
    if (pageNum === 0 && !append) setLoading(true)
    else setLoadingMore(true)
    setError(null)

    try {
      if (debouncedSearch) {
        const results = await productService.searchProductsAdvanced(debouncedSearch)
        setProducts(results)
        setTotalPages(0)
        setTotalElements(results.length)
        setPage(0)
      } else {
        const result: PageResponse<ProductResponse> = await productService.getActivePaginated({
          page: pageNum,
          size: PAGE_SIZE,
          category: selectedCategory || undefined,
        })

        if (append) {
          setProducts((prev) => {
            const existing = new Set(prev.map((p) => p.id))
            const newOnes = result.content.filter((p) => !existing.has(p.id))
            return [...prev, ...newOnes]
          })
        } else {
          setProducts(result.content)
        }
        setTotalPages(result.totalPages)
        setTotalElements(result.totalElements)
        setPage(pageNum)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load products')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [debouncedSearch, selectedCategory])

  useEffect(() => {
    fetchProducts(0, false)
  }, [fetchProducts])

  const handleLoadMore = () => {
    if (loadingMore || page >= totalPages - 1) return
    fetchProducts(page + 1, true)
  }

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat === selectedCategory ? '' : cat)
    setPage(0)
  }

  const handleSearchClear = () => {
    setSearch('')
    setDebouncedSearch('')
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ShoppingBag className="size-5 text-primary" />
        <h1 className="text-lg font-semibold text-ink">Products</h1>
        {!loading && (
          <span className="text-xs text-body ml-auto">{totalElements} product{totalElements !== 1 ? 's' : ''}</span>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 pr-8"
        />
        {search && (
          <button onClick={handleSearchClear} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-ink">
            <X className="size-4" />
          </button>
        )}
      </div>

      {categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('')}
            className={cn(
              'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-all whitespace-nowrap h-9',
              !selectedCategory
                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                : 'border-hairline bg-surface text-body hover:border-hairline-strong hover:bg-surface-elevated hover:text-ink',
            )}
          >
            All
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.name
            return (
              <button
                key={cat.id}
                onClick={() => handleCategorySelect(cat.name)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-all whitespace-nowrap h-9',
                  active
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-hairline bg-surface text-body hover:border-hairline-strong hover:bg-surface-elevated hover:text-ink',
                )}
              >
                {active && <span className="text-primary-foreground/70 text-xs">✓</span>}
                {cat.name}
              </button>
            )
          })}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-8 text-center">
          <AlertCircle className="size-8 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => fetchProducts(0, false)}>
            Retry
          </Button>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Package className="size-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No products found</p>
          {(search || selectedCategory) && (
            <Button variant="outline" size="sm" onClick={handleSearchClear}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={() => setSelectedProduct(product)}
                />
              ))}
            </div>
          </AnimatePresence>

          {page < totalPages - 1 && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="min-w-[140px]"
              >
                {loadingMore ? (
                  <><Loader2 className="mr-2 size-4 animate-spin" /> Loading...</>
                ) : (
                  'Load more'
                )}
              </Button>
            </div>
          )}
        </>
      )}

      <ProductDetail
        product={selectedProduct}
        open={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}
