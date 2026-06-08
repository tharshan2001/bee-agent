import { create } from 'zustand'
import { authService, type AuthResponse } from '@/services/authService'

interface AuthState {
  user: AuthResponse | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string, role?: string) => Promise<void>
  logout: () => void
  initialize: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password, role) => {
    console.log('[AuthStore] Login started:', email)
    try {
      const user = await authService.login({ email, password, role })
      localStorage.setItem('auth_user', JSON.stringify(user))
      localStorage.setItem('auth_token', user.token)
      console.log('[AuthStore] Login complete, user persisted:', { userId: user.userId, role: user.role })
      set({ user, isAuthenticated: true })
    } catch (error) {
      console.error('[AuthStore] Login rejected:', { email, error })
      throw error
    }
  },

  logout: () => {
    console.log('[AuthStore] Logging out')
    localStorage.removeItem('auth_user')
    localStorage.removeItem('auth_token')
    set({ user: null, isAuthenticated: false })
  },

  initialize: () => {
    const stored = localStorage.getItem('auth_user')
    const token = localStorage.getItem('auth_token')
    if (stored && token) {
      try {
        const user = JSON.parse(stored) as AuthResponse
        console.log('[AuthStore] Restored session:', { userId: user.userId, role: user.role })
        set({ user, isAuthenticated: true, isLoading: false })
        return
      } catch {
        console.warn('[AuthStore] Invalid stored session, clearing')
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_token')
      }
    }
    console.log('[AuthStore] No stored session found')
    localStorage.removeItem('auth_token')
    set({ isLoading: false })
  },
}))
