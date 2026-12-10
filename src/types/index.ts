export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED'

export interface OrderItemResponse {
  id: string
  productId: string
  productName: string
  productItemCode: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface OrderItemRequest {
  productItemCode: string
  quantity: number
}

export interface CreateOrderRequest {
  agentCode?: string
  customerPhoneNumber: string
  notes?: string
  items: OrderItemRequest[]
}

export interface OrderResponse {
  id: string
  orderNumber: string
  agentId: string | null
  agentCode: string | null
  agentName: string | null
  customerId: string | null
  customerName: string | null
  customerPhone: string | null
  totalAmount: number
  status: OrderStatus
  notes: string | null
  createdById: string
  createdByName: string
  createdAt: string
  updatedAt: string
  district: string | null
  deliveryStatus: string | null
  deliveryAssignedToId: string | null
  deliveryAssignedToName: string | null
  deliveryScheduledDate: string | null
  deliveryNotes: string | null
  orderSource: 'AGENT' | 'DIRECT'
  items: OrderItemResponse[]
}

export interface InventoryResponse {
  id: string
  productId: string
  productName: string
  productItemCode: string
  quantity: number
  reservedQuantity: number
  availableQuantity: number
  reorderLevel: number
  isLowStock: boolean
  createdAt: string
  updatedAt: string
}

export interface ProductResponse {
  id: string
  name: string
  itemCode: string
  description: string
  category: string
  price: number
  costPrice: number
  isActive: boolean
  imageUrls: string[]
  inventory: InventoryResponse
  createdAt: string
  updatedAt: string
}

export interface AddressRequest {
  street: string
  addressLine2?: string
  city: string
  district: string
  postalCode: string
  country?: string
}

export interface CustomerRequest {
  firstName: string
  lastName: string
  phoneNumber: string
  email?: string
  address: AddressRequest
}

export interface AddressResponse {
  id: string
  street: string
  addressLine2: string | null
  city: string
  district: string
  postalCode: string
  country: string | null
}

export interface CustomerResponse {
  id: string
  customerCode: string
  firstName: string
  lastName: string
  phoneNumber: string
  email: string
  totalOrders: number
  address: AddressResponse
  createdAt: string
  updatedAt: string
}

export interface Agent {
  id: string
  userId: string
  email: string
  firstName: string
  lastName: string
  fullName: string
  agentCode: string
  addressLine1: string
  addressLine2: string | null
  city: string
  postalCode: string | null
  district: string
  country: string | null
  phoneNumber: string | null
  commissionRate: number
  commissionType: 'DEFAULT' | 'PERFORMANCE'
  totalSales: number
  totalCommission: number
  isActive: boolean
  userStatus: string
  nicNumber: string | null
  nicDocumentUrl: string | null
  nicDocumentName: string | null
  nicDocumentType: string | null
  bankPassbookDocumentUrl: string | null
  bankPassbookDocumentName: string | null
  bankPassbookDocumentType: string | null
  bankAccountNumber: string | null
  bankName: string | null
  bankBranch: string | null
  createdAt: string
  updatedAt: string
}
