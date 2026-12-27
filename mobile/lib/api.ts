import axios from 'axios'
import { useAuthStore } from '../store/authStore'
import { toast } from './toast'

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://maktaba-1-28ph.onrender.com/api'
export const SITE = 'https://maktaba-phi.vercel.app'

const api = axios.create({
  baseURL: API_URL,
  timeout: 90_000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error) => {
  const { token, logout } = useAuthStore.getState()
  // An answer to a request made with an older token says nothing about this session
  if (error.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
    logout()
    toast('Your session ended. Sign in again.', 'bad')
  }
  return Promise.reject(error)
})

/** The free server sleeps when unused and takes up to a minute to start, so nudge it early. */
export const wakeServer = () => { fetch(`${API_URL.replace(/\/api\/?$/, '')}/health`).catch(() => {}) }

export default api
