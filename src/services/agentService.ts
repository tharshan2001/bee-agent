import api from './api'
import type { ApiResponse, Agent } from '@/types'

export const agentService = {
  getByCode: async (agentCode: string): Promise<Agent> => {
    const response = await api.get<ApiResponse<Agent>>(`/agents/code/${agentCode}`)
    return response.data.data!
  },

  getById: async (id: string): Promise<Agent> => {
    const response = await api.get<ApiResponse<Agent>>(`/agents/${id}`)
    return response.data.data!
  },

  update: async (id: string, data: FormData): Promise<Agent> => {
    const response = await api.patch<ApiResponse<Agent>>(`/agents/${id}`, data)
    return response.data.data!
  },
}

export default agentService
