import axios, { type AxiosResponse, type AxiosError } from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }

  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (config.url?.includes('/auth/')) {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, { baseURL: config.baseURL })
  }
  return config
})

const REASON_MAP: Record<number, string> = {
  401: 'session_expired',
  403: 'forbidden',
}

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    const isAuthEndpoint = error.config?.url?.includes('/auth/')
    if (isAuthEndpoint) {
      return Promise.reject(error)
    }

    console.error('[API] Response error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
    })

    if (!error.response) {
      window.location.href = '/login?reason=network_error'
    } else {
      const reason = REASON_MAP[error.response.status]
      if (reason) {
        window.location.href = `/login?reason=${reason}`
      }
    }
    return Promise.reject(error)
  }
)

export default api
