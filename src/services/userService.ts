import api from './api'
import type { ApiResponse } from '@/types'

export interface UserResponse {
  id: string
  email: string
  firstName: string
  lastName: string
  phoneNumber: string | null
  role: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT' | 'DRIVER'
  status: 'ACTIVE' | 'INACTIVE' | 'LOCKED'
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string
}

export interface UserRequest {
  email: string
  firstName: string
  lastName: string
  phoneNumber?: string
  role: 'ADMIN' | 'AGENT' | 'DRIVER'
  status?: 'ACTIVE' | 'INACTIVE' | 'LOCKED'
}

export interface UserUpdateRequest {
  email: string
  firstName: string
  lastName: string
  phoneNumber?: string
}

export const userService = {
  getAllUsers: async (): Promise<UserResponse[]> => {
    const response = await api.get<ApiResponse<UserResponse[]>>('/users')
    return response.data.data ?? []
  },

  getUserById: async (id: string): Promise<UserResponse> => {
    const response = await api.get<ApiResponse<UserResponse>>(`/users/${id}`)
    return response.data.data!
  },

  createUser: async (data: UserRequest): Promise<UserResponse> => {
    const response = await api.post<ApiResponse<UserResponse>>('/users', data)
    return response.data.data!
  },

  updateUser: async (id: string, data: UserUpdateRequest): Promise<UserResponse> => {
    const response = await api.patch<ApiResponse<UserResponse>>(`/users/${id}`, data)
    return response.data.data!
  },

  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`)
  },

  activateUser: async (id: string): Promise<UserResponse> => {
    const response = await api.put<ApiResponse<UserResponse>>(`/users/${id}/activate`)
    return response.data.data!
  },
}

export default userService
