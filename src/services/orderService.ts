import api from './api'
import type { ApiResponse, OrderResponse, CreateOrderRequest } from '@/types'

export const orderService = {
  createOrder: async (data: CreateOrderRequest): Promise<OrderResponse> => {
    console.log('[Order] Creating order:', { customerPhone: data.customerPhoneNumber, items: data.items.length, notes: data.notes })
    try {
      const response = await api.post<ApiResponse<OrderResponse>>('/orders', data)
      console.log('[Order] Created:', { orderNumber: response.data.data?.orderNumber, status: response.data.data?.status })
      return response.data.data!
    } catch (error) {
      console.error('[Order] Create failed:', error)
      throw error
    }
  },

  getById: async (id: string): Promise<OrderResponse> => {
    console.log('[Order] Fetching by ID:', id)
    const response = await api.get<ApiResponse<OrderResponse>>(`/orders/${id}`)
    console.log('[Order] Fetched by ID:', { orderNumber: response.data.data?.orderNumber })
    return response.data.data!
  },

  getByNumber: async (orderNumber: string): Promise<OrderResponse> => {
    console.log('[Order] Fetching by number:', orderNumber)
    const response = await api.get<ApiResponse<OrderResponse>>(`/orders/number/${orderNumber}`)
    return response.data.data!
  },

  getMyOrders: async (): Promise<OrderResponse[]> => {
    console.log('[Order] Fetching my orders')
    try {
      const response = await api.get<ApiResponse<OrderResponse[]>>('/orders/my')
      console.log('[Order] My orders fetched:', { count: response.data.data?.length ?? 0 })
      return response.data.data ?? []
    } catch (error) {
      console.error('[Order] Fetch my orders failed:', error)
      throw error
    }
  },

  getByAgentId: async (agentId: string): Promise<OrderResponse[]> => {
    console.log('[Order] Fetching by agent ID (admin):', agentId)
    try {
      const response = await api.get<ApiResponse<OrderResponse[]>>(`/orders/agent/${agentId}`)
      console.log('[Order] Agent orders fetched:', { count: response.data.data?.length ?? 0 })
      return response.data.data ?? []
    } catch (error) {
      console.error('[Order] Fetch by agent failed:', error)
      throw error
    }
  },

  getByCustomerId: async (customerId: string): Promise<OrderResponse[]> => {
    console.log('[Order] Fetching by customer ID:', customerId)
    const response = await api.get<ApiResponse<OrderResponse[]>>(`/orders/customer/${customerId}`)
    console.log('[Order] Customer orders fetched:', { count: response.data.data?.length ?? 0 })
    return response.data.data ?? []
  },
}

export default orderService
