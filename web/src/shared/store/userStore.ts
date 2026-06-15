// 全局状态管理
import { create } from 'zustand'
import { User, authStorage, authApi } from '../services/api'

interface UserState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  checkAuth: () => Promise<void>
  setUser: (user: User) => void
}

export const useUserStore = create<UserState>((set) => ({
  user: authStorage.getUser(),
  token: authStorage.getToken(),
  isAuthenticated: !!authStorage.getToken(),
  loading: false,

  login: async (email: string, password: string) => {
    set({ loading: true })
    try {
      const res = await authApi.login({ email, password })
      if (res.code === 0 && res.data) {
        authStorage.setToken(res.data.token)
        authStorage.setUser(res.data.user)
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          loading: false,
        })
        return true
      }
      set({ loading: false })
      return false
    } catch (error) {
      console.error('登录失败:', error)
      set({ loading: false })
      return false
    }
  },

  logout: () => {
    authStorage.clear()
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    })
    window.location.href = '/login'
  },

  checkAuth: async () => {
    const token = authStorage.getToken()
    if (!token) {
      set({ isAuthenticated: false, user: null })
      return
    }

    set({ loading: true })
    try {
      const res = await authApi.me()
      if (res.code === 0 && res.data) {
        authStorage.setUser(res.data)
        set({
          user: res.data,
          isAuthenticated: true,
          loading: false,
        })
      } else {
        authStorage.clear()
        set({ isAuthenticated: false, user: null, loading: false })
      }
    } catch (error) {
      authStorage.clear()
      set({ isAuthenticated: false, user: null, loading: false })
    }
  },

  setUser: (user: User) => {
    authStorage.setUser(user)
    set({ user })
  },
}))