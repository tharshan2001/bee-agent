import api from './api'
import type { ApiResponse, ProductResponse } from '@/types'

export const productService = {
  getActiveProducts: async (): Promise<ProductResponse[]> => {
    console.log('[Product] Fetching active products')
    try {
      const response = await api.get<ApiResponse<ProductResponse[]>>('/products/active')
      console.log('[Product] Active products fetched:', { count: response.data.data?.length ?? 0 })
      return response.data.data ?? []
    } catch (error) {
      console.error('[Product] Fetch active products failed:', error)
      throw error
    }
  },
}

export default productService
