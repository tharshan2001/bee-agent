import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { PlusIcon, Trash2Icon, Loader2Icon, PackageOpenIcon } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { orderService } from '@/services/orderService'
import { productService } from '@/services/productService'
import type { OrderResponse, ProductResponse } from '@/types'

const STATUS_VARIANT: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link'; className?: string }> = {
  PENDING: { variant: 'outline' },
  CONFIRMED: { variant: 'secondary' },
  PROCESSING: { variant: 'default' },
  SHIPPED: { variant: 'default', className: 'bg-blue-100 text-blue-800 hover:bg-blue-100' },
  DELIVERED: { variant: 'default', className: 'bg-green-100 text-green-800 hover:bg-green-100' },
  CANCELLED: { variant: 'destructive' },
  RETURNED: { variant: 'destructive', className: 'bg-orange-100 text-orange-800 hover:bg-orange-100' },
}

function formatPrice(amount: number): string {
  return `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy')
  } catch {
    return dateStr
  }
}

interface LineItem {
  productItemCode: string
  quantity: number
}

export default function Orders() {
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null)
  const [showCreateSheet, setShowCreateSheet] = useState(false)
  const [products, setProducts] = useState<ProductResponse[]>([])
  const [customerPhone, setCustomerPhone] = useState('')
  const [lineItems, setLineItems] = useState<LineItem[]>([{ productItemCode: '', quantity: 1 }])
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [retry, setRetry] = useState(0)

  useEffect(() => {
    console.log('[Orders] Loading my orders (retry:', retry, ')')
    let cancelled = false
    orderService.getMyOrders()
      .then((data) => {
        if (!cancelled) {
          console.log('[Orders] Loaded:', { count: data.length })
          setOrders(data)
          setError(null)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Failed to load orders'
          console.error('[Orders] Load failed:', message)
          setError(message)
          setOrders([])
          setLoading(false)
        }
      })
    return () => {
      console.log('[Orders] Cancelling previous fetch')
      cancelled = true
    }
  }, [retry])

  const openCreateSheet = async () => {
    console.log('[Orders] Opening create sheet')
    setShowCreateSheet(true)
    setCustomerPhone('')
    setLineItems([{ productItemCode: '', quantity: 1 }])
    setNotes('')
    try {
      const data = await productService.getActiveProducts()
      console.log('[Orders] Products loaded for sheet:', { count: data.length })
      setProducts(data.filter((p) => p.isActive))
    } catch {
      console.error('[Orders] Failed to load products for sheet')
      toast.error('Failed to load products')
    }
  }

  const addLineItem = () => {
    setLineItems((prev) => [...prev, { productItemCode: '', quantity: 1 }])
  }

  const removeLineItem = (index: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index))
  }

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    )
  }

  const handleCreateOrder = async () => {
    if (!customerPhone.trim()) {
      toast.error('Customer phone is required')
      return
    }
    const validItems = lineItems.filter((item) => item.productItemCode && item.quantity > 0)
    if (validItems.length === 0) {
      toast.error('Add at least one product')
      return
    }

    console.log('[Orders] Submitting order:', { customerPhone: customerPhone.trim(), items: validItems.length })
    setSubmitting(true)
    try {
      const order = await orderService.createOrder({
        customerPhoneNumber: customerPhone.trim(),
        notes: notes.trim() || undefined,
        items: validItems.map((item) => ({
          productItemCode: item.productItemCode,
          quantity: item.quantity,
        })),
      })
      console.log('[Orders] Order created:', { orderNumber: order.orderNumber, id: order.id })
      toast.success(`Order ${order.orderNumber} created`)
      setShowCreateSheet(false)
      setOrders((prev) => [order, ...prev])
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      console.error('[Orders] Create failed:', axiosErr?.response?.data?.message || err)
      toast.error(axiosErr?.response?.data?.message || 'Failed to create order')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedProduct = (code: string) => products.find((p) => p.itemCode === code)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">My Orders</h1>
        <Button onClick={openCreateSheet} size="sm">
          <PlusIcon className="size-4" />
          New
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setRetry((c) => c + 1)}>
            Retry
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <PackageOpenIcon className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No orders yet</p>
          <Button variant="outline" size="sm" onClick={openCreateSheet}>
            Create your first order
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card
              key={order.id}
              className="cursor-pointer transition-colors hover:bg-muted/50"
              onClick={() => {
                console.log('[Orders] Viewing details:', { orderNumber: order.orderNumber, status: order.status })
                setSelectedOrder(order)
              }}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{order.orderNumber}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {order.customerName || 'Unknown'}
                    </p>
                  </div>
                  <Badge
                    variant={STATUS_VARIANT[order.status]?.variant}
                    className={STATUS_VARIANT[order.status]?.className}
                  >
                    {order.status}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{formatPrice(order.totalAmount)}</span>
                  <span>{formatDate(order.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Sheet open={showCreateSheet} onOpenChange={setShowCreateSheet}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[90dvh] overflow-y-auto rounded-t-xl px-4 pb-6 pt-4">
          <SheetHeader className="px-0">
            <SheetTitle>New Order</SheetTitle>
          </SheetHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Customer Phone</Label>
              <Input
                placeholder="+94771234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Products</Label>
                <Button variant="ghost" size="xs" onClick={addLineItem}>
                  <PlusIcon className="size-3" />
                  Add
                </Button>
              </div>
              {lineItems.map((item, index) => (
                <div key={index} className="flex items-start gap-2">
                  <div className="flex-1 space-y-1.5">
                    <Select
                      value={item.productItemCode}
                      onValueChange={(val) => updateLineItem(index, 'productItemCode', val ?? '')}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.length === 0 && (
                          <SelectItem value="" disabled>
                            No products available
                          </SelectItem>
                        )}
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.itemCode}>
                            {p.name} ({p.itemCode}) — {formatPrice(p.price)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {item.productItemCode && selectedProduct(item.productItemCode) && (
                      <p className="px-1 text-xs text-muted-foreground">
                        {formatPrice(selectedProduct(item.productItemCode)!.price)} each &bull;{' '}
                        Stock: {selectedProduct(item.productItemCode)!.inventory.availableQuantity}
                      </p>
                    )}
                  </div>
                  <div className="w-20 shrink-0">
                    <Input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(index, 'quantity', Math.max(1, Number(e.target.value)))}
                    />
                  </div>
                  {lineItems.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="mt-0 shrink-0"
                      onClick={() => removeLineItem(index)}
                    >
                      <Trash2Icon className="size-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Notes (optional)</Label>
              <Input
                placeholder="Delivery instructions, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <SheetFooter className="mt-4 px-0">
            <div className="flex w-full gap-2">
              <SheetClose
                render={<Button variant="outline" className="flex-1" />}
              >
                Cancel
              </SheetClose>
              <Button className="flex-1" onClick={handleCreateOrder} disabled={submitting}>
                {submitting && <Loader2Icon className="size-4 animate-spin" />}
                {submitting ? 'Creating...' : 'Place Order'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Order Details</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{selectedOrder.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">Source: {selectedOrder.orderSource}</p>
                </div>
                <Badge
                  variant={STATUS_VARIANT[selectedOrder.status]?.variant}
                  className={STATUS_VARIANT[selectedOrder.status]?.className}
                >
                  {selectedOrder.status}
                </Badge>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Items</p>
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">
                      {item.productName}{' '}
                      <span className="text-muted-foreground">x{item.quantity}</span>
                    </span>
                    <span className="shrink-0 font-medium">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(selectedOrder.totalAmount)}</span>
                </div>
              </div>

              {selectedOrder.customerName && (
                <>
                  <Separator />
                  <div className="space-y-1 text-sm">
                    <p className="text-xs font-medium text-muted-foreground">Customer</p>
                    <p>{selectedOrder.customerName}</p>
                    <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                  </div>
                </>
              )}

              <Separator />
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>Created: {formatDate(selectedOrder.createdAt)}</p>
                <p>By: {selectedOrder.createdByName}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
