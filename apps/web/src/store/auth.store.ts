import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api, setTokens, clearTokens } from '@/lib/api'

interface User {
  id: string
  firstName: string
  lastName: string
  phone: string
  email?: string
  role: string
  avatarUrl?: string
  isPhoneVerified: boolean
}

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (phone: string, password: string) => Promise<void>
  logout: () => Promise<void>
  fetchMe: () => Promise<void>
  setUser: (user: User) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (phone, password) => {
        set({ isLoading: true })
        try {
          const { data } = await api.post('/auth/login', { phone, password })
          setTokens(data.data.accessToken, data.data.refreshToken)
          set({ isAuthenticated: true })
          await get().fetchMe()
        } finally {
          set({ isLoading: false })
        }
      },

      logout: async () => {
        try {
          const rt = localStorage.getItem('surf_rt')
          if (rt) await api.post('/auth/logout', { refreshToken: rt })
        } catch {}
        clearTokens()
        set({ user: null, isAuthenticated: false })
      },

      fetchMe: async () => {
        try {
          const { data } = await api.get('/users/me')
          set({ user: data.data, isAuthenticated: true })
        } catch {
          set({ user: null, isAuthenticated: false })
        }
      },

      setUser: (user) => set({ user }),
    }),
    {
      name: 'surf-auth',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    },
  ),
)
