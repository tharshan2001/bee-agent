import api from './api'
import type { ApiResponse } from '@/types'

export interface LoginRequest {
  email: string
  password: string
  role?: string
}

export interface AuthResponse {
  token: string
  refreshToken: string
  userId: string
  email: string
  firstName: string
  lastName: string
  role: string
  mustChangePassword: boolean
  expiresAt: string
  // agent-specific fields (present when the user is an agent)
  agentId?: string
  agentCode?: string
  addressLine1?: string
  addressLine2?: string | null
  city?: string
  postalCode?: string | null
  district?: string
  country?: string | null
  commissionRate?: number
  commissionType?: 'DEFAULT' | 'PERFORMANCE'
  userStatus?: string
  isActive?: boolean
  phoneNumber?: string | null
}

export const authService = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    console.log('[Auth] Login attempt:', { email: data.email, role: data.role })
    try {
      const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', data)
      console.log('[Auth] Login success:', { email: data.email, role: response.data.data?.role })
      return response.data.data!
    } catch (error) {
      console.error('[Auth] Login failed:', { email: data.email, error })
      throw error
    }
  },

  forgotPassword: async (email: string): Promise<void> => {
    console.log('[Auth] Forgot password:', email)
    await api.post('/auth/forgot-password', { email })
  },

  verifyOtp: async (email: string, otp: string): Promise<{ resetToken: string }> => {
    console.log('[Auth] Verify OTP:', { email })
    const response = await api.post<ApiResponse<{ resetToken: string }>>('/auth/verify-otp', { email, otp })
    return response.data.data!
  },

  resetPassword: async (resetToken: string, newPassword: string): Promise<void> => {
    console.log('[Auth] Reset password')
    await api.post('/auth/reset-password', { resetToken, newPassword })
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    console.log('[Auth] Change password')
    await api.post('/auth/change-password', { currentPassword, newPassword })
  },
}

export default authService
