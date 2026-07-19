import api from './api'
import type { ApiResponse, CommissionResponse, PendingPaymentSummary } from '@/types'

export const commissionService = {
  getMyCommissions: async (): Promise<CommissionResponse[]> => {
    const response = await api.get<ApiResponse<CommissionResponse[]>>('/commissions/my')
    return response.data.data ?? []
  },

  getMyPendingPayment: async (): Promise<PendingPaymentSummary> => {
    const response = await api.get<ApiResponse<PendingPaymentSummary>>('/commissions/my/pending-payment')
    return response.data.data!
  },

  downloadPayoutPdf: (payoutId: string) => {
    const baseUrl = import.meta.env.VITE_API_URL
    window.open(`${baseUrl}/payouts/${payoutId}/pdf`, '_blank')
  },
}

export default commissionService
