import api from './api'
import type { ApiResponse, LeaderboardEntry, AgentDashboardStats } from '@/types'

export interface LeaderboardParams {
  metric?: 'revenue' | 'orders' | 'commission' | 'avgOrderValue'
  limit?: number
  district?: string
  startDate?: string
  endDate?: string
}

export const salesService = {
  getLeaderboard: async (params?: LeaderboardParams): Promise<LeaderboardEntry[]> => {
    const response = await api.get<ApiResponse<LeaderboardEntry[]>>('/sales/leaderboard', { params })
    return response.data.data ?? []
  },

  getMyRank: async (params?: Omit<LeaderboardParams, 'limit'>): Promise<LeaderboardEntry[]> => {
    const response = await api.get<ApiResponse<LeaderboardEntry[]>>('/sales/leaderboard/my-rank', { params })
    return response.data.data ?? []
  },

  getMyStats: async (): Promise<AgentDashboardStats> => {
    const response = await api.get<ApiResponse<AgentDashboardStats>>('/sales/my-stats')
    return response.data.data!
  },
}

export default salesService
