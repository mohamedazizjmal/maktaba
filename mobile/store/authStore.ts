import { create } from 'zustand'
import { getItem, removeItem, setItem } from '../lib/storage'

export interface User {
  id: string
  email: string
  username: string
  full_name: string | null
  bio?: string | null
}

interface AuthStore {
  user: User | null
  token: string | null
  /** False until the saved session has been read from the phone. */
  ready: boolean
  setAuth: (user: User, token: string) => Promise<void>
  setUser: (user: User) => Promise<void>
  logout: () => Promise<void>
  loadAuth: () => Promise<void>
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  ready: false,
  setAuth: async (user, token) => {
    set({ user, token })
    await setItem('token', token)
    await setItem('user', JSON.stringify(user))
  },
  setUser: async (user) => {
    set({ user })
    await setItem('user', JSON.stringify(user))
  },
  logout: async () => {
    set({ user: null, token: null })
    await removeItem('token')
    await removeItem('user')
  },
  loadAuth: async () => {
    try {
      const [token, user] = await Promise.all([getItem('token'), getItem('user')])
      if (token && user) set({ token, user: JSON.parse(user) })
    } catch {
      // Unreadable storage means signing in again
    } finally {
      set({ ready: true })
    }
  },
}))
