import { useCallback, useState } from 'react'
import { Alert, Platform } from 'react-native'
import { useFocusEffect } from 'expo-router'
import api from './api'
import { toast } from './toast'

export type ShelfType = 'want_to_read' | 'reading' | 'read'
export const SHELVES: { type: ShelfType; label: string }[] = [
  { type: 'want_to_read', label: 'Want to read' },
  { type: 'reading', label: 'Reading' },
  { type: 'read', label: 'Read' },
]
export const shelfLabel = (t: ShelfType) => SHELVES.find(s => s.type === t)!.label

export interface ShelfEntry { id: string; book_id: string; shelf_type: ShelfType; progress_pages: number; notes: string | null; created_at: string; book_title: string | null; book_cover: string | null; book_authors: string[] | null }
export interface SearchBook { open_library_id: string; title: string; authors: string[]; cover_url: string | null; publish_year: number | null }
export interface Book { id: string; title: string; authors: string[] | null; description: string | null; cover_url: string | null; genres: string[] | null; publish_year: number | null; page_count: number | null; average_rating: number; ratings_count: number }
export interface Recommendation { id: string; title: string; authors: string[]; cover_url: string | null; reason: string }
export interface Review { id: string; book_id: string; rating: number; content: string | null; contains_spoiler: boolean; created_at: string; username: string | null; book_title: string | null }
export interface Reader { id: string; username: string; full_name: string | null; is_following?: boolean }
export interface Club { id: string; name: string; description: string | null; is_public: boolean; members_count: number; is_member: boolean; is_owner: boolean; owner: Reader | null; current_book: { id: string; title: string; cover_url: string | null } | null }

/** The API sends a string for its own errors and a list for validation errors. */
export function errorText(e: unknown, fallback = 'That did not work. Check your connection and try again.'): string {
  const detail = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg
  return fallback
}
export const statusOf = (e: unknown) => (e as { response?: { status?: number } })?.response?.status

export const authorsText = (a?: string[] | null) => a?.filter(Boolean).join(', ') || 'Unknown author'
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export async function searchBooks(q: string, limit = 10): Promise<SearchBook[]> {
  try {
    return (await api.get('/books/search', { params: { q, limit } })).data
  } catch (e) {
    // The API answers 404 when nothing matches
    if (statusOf(e) === 404) return []
    throw e
  }
}

/** Search results live on Open Library until saved; saving returns our own id. */
export const saveBook = async (openLibraryId: string): Promise<string> =>
  (await api.post('/books/save', null, { params: { ol_id: openLibraryId } })).data.id

export async function putOnShelf(bookId: string, type: ShelfType): Promise<ShelfEntry> {
  const res = await api.post('/shelves/', { book_id: bookId, shelf_type: type })
  toast(`Moved to ${shelfLabel(type)}`)
  return res.data
}

/** Open Library descriptions carry Markdown leftovers. */
export const cleanDescription = (text: string) => text
  .split(/\n\s*-{3,}|\n\s*_{3,}/)[0]
  .replace(/^\s*\[[^\]]+\]:.*$/gm, '')
  .replace(/\(?\[source\](\[\d+\]|\([^)]*\))\)?/gi, '')
  .replace(/\[([^\]]+)\](\[\d+\]|\(https?:[^)]*\))/g, '$1')
  .replace(/\*\*/g, '')
  .trim()

export function timeAgo(date: string) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  return days < 30 ? `${days} d ago` : new Date(date).toLocaleDateString()
}

export function hash(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Ask before something that cannot be undone. */
export function confirm(title: string, message: string, action: string, run: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n${message}`)) run(); return }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: run }])
}

/** Loads whenever the screen comes into view, so changes made elsewhere show up. Pass a stable function. */
export function useLoad(load: () => Promise<unknown>) {
  const [state, setState] = useState({ loading: true, failed: false })
  const [refreshing, setRefreshing] = useState(false)
  const run = useCallback(async () => {
    try { await load(); setState({ loading: false, failed: false }) } catch { setState({ loading: false, failed: true }) }
  }, [load])
  useFocusEffect(useCallback(() => { run() }, [run]))
  const refresh = async () => { setRefreshing(true); await run(); setRefreshing(false) }
  return { ...state, refreshing, refresh }
}
