import api from './api'
import type { ApiResponse, CustomerResponse } from '@/types'

export const customerService = {
  getByPhone: async (phone: string): Promise<CustomerResponse> => {
    console.log('[Customer] Fetching by phone:', phone)
    try {
      const response = await api.get<ApiResponse<CustomerResponse>>(`/customers/phone/${phone}`)
      console.log('[Customer] Fetched:', { name: `${response.data.data?.firstName} ${response.data.data?.lastName}` })
      return response.data.data!
    } catch (error) {
      console.error('[Customer] Fetch by phone failed:', { phone, error })
      throw error
    }
  },
}

export default customerService
