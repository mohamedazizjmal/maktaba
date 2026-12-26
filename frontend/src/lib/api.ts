import axios from 'axios'
import { useAuthStore } from '@/store/authStore'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3500/api',
  timeout: 90_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// An expired session ends everywhere at once
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && localStorage.getItem('token') && !error.config?.url?.startsWith('/auth/login')) {
    useAuthStore.getState().logout()
    if (window.location.pathname !== '/login') window.location.assign('/login?expired=1')
  }
  return Promise.reject(error)
})

/** The free server sleeps when unused and takes up to a minute to start, so nudge it early. */
export function wakeServer() {
  fetch(`${api.defaults.baseURL!.replace(/\/api\/?$/, '')}/health`, { mode: 'no-cors' }).catch(() => {})
}

export default api
