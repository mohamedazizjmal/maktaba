import { create } from 'zustand'
import api from './api'

/** How many notifications are unread, shown on the bell. */
export const useUnread = create<{ unread: number }>(() => ({ unread: 0 }))
export const checkUnread = () => api.get('/notifications/unread-count').then(r => useUnread.setState({ unread: r.data.count })).catch(() => {})
