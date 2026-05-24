import axios, { AxiosError, type AxiosRequestConfig } from 'axios'
import toast from 'react-hot-toast'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Silent refresh on 401, then retry once
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean }
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = getRefreshToken()
        if (!refreshToken) throw new Error('No refresh token')
        const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken })
        setTokens(data.data.accessToken, data.data.refreshToken)
        original.headers = { ...original.headers, Authorization: `Bearer ${data.data.accessToken}` }
        return api(original)
      } catch {
        clearTokens()
        window.location.href = '/auth/login'
      }
    }
    const msg = (error.response?.data as any)?.message || 'Something went wrong'
    if (error.response?.status !== 401) toast.error(msg)
    return Promise.reject(error)
  },
)

// ── Token helpers (localStorage — acceptable for PWA MVP, move to httpOnly cookies in v2) ──
export const getAccessToken  = () => typeof window !== 'undefined' ? localStorage.getItem('surf_at') : null
export const getRefreshToken = () => typeof window !== 'undefined' ? localStorage.getItem('surf_rt') : null
export const setTokens = (at: string, rt: string) => {
  localStorage.setItem('surf_at', at)
  localStorage.setItem('surf_rt', rt)
}
export const clearTokens = () => {
  localStorage.removeItem('surf_at')
  localStorage.removeItem('surf_rt')
}
