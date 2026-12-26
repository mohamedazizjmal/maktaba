import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { authorsText, errorText, putOnShelf, saveBook, SearchBook, SHELVES, ShelfType } from '../lib/books'
import { toast } from '../lib/toast'
import { C, F } from '../lib/theme'
import { Chips, Cover, T } from './ui'

const W = 116
const H = W * 1.5

/** Covers standing on a lit ledge, scrolling sideways. */
export function Shelf({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ minWidth: '100%', paddingHorizontal: 18, paddingTop: 14, gap: 18 }}>
      <LinearGradient colors={['transparent', 'rgba(124,58,237,0.28)']} style={{ position: 'absolute', left: 0, right: 0, top: 14, height: H }} />
      <LinearGradient colors={['#5B54A6', '#2C2950', '#1D1B38']} style={{ position: 'absolute', left: 0, right: 0, top: 14 + H, height: 9 }} />
      {children}
    </ScrollView>
  )
}

export function ShelfBook({ id, title, authors, cover, children }: { id: string; title: string | null; authors?: string[] | null; cover?: string | null; children?: React.ReactNode }) {
  const router = useRouter()
  return (
    <View style={{ width: W }}>
      <Pressable role="link" aria-label={title ?? 'Book'} onPress={() => router.push(`/book/${id}`)} style={({ pressed }) => pressed && { transform: [{ translateY: -5 }] }}><Cover src={cover} title={title} authors={authors} width={W} /></Pressable>
      <Label title={title} authors={authors} />
      {children}
    </View>
  )
}
const Label = ({ title, authors }: { title: string | null; authors?: string[] | null }) => (
  <View style={{ paddingTop: 18 }}><T numberOfLines={2} style={{ fontFamily: F.bold, fontSize: 14, lineHeight: 19 }}>{title || 'Untitled'}</T><T kind="small" numberOfLines={1} style={{ fontSize: 13 }}>{authorsText(authors)}</T></View>
)

/** Opening a search result saves it first. */
export function useOpenResult() {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const open = async (b: SearchBook) => {
    if (busy) return
    setBusy(b.open_library_id)
    try { router.push(`/book/${await saveBook(b.open_library_id)}`) } catch (e) { toast(errorText(e), 'bad') } finally { setBusy(null) }
  }
  return { busy, open }
}

export function ResultShelf({ books }: { books: SearchBook[] }) {
  const { busy, open } = useOpenResult()
  return (
    <Shelf>{books.map(b => (
      <View key={b.open_library_id} style={{ width: W, opacity: busy === b.open_library_id ? 0.5 : 1 }}>
        <Pressable role="link" aria-label={b.title} onPress={() => open(b)}><Cover src={b.cover_url} title={b.title} authors={b.authors} width={W} /></Pressable>
        <Label title={b.title} authors={b.authors} />
      </View>
    ))}</Shelf>
  )
}

/** One search result as a row, with the shelves to put it on. */
export function ResultRow({ book }: { book: SearchBook }) {
  const { busy, open } = useOpenResult()
  const [type, setType] = useState<ShelfType>()
  const [saving, setSaving] = useState(false)
  const add = async (next: ShelfType) => {
    if (saving) return
    setSaving(true)
    try { await putOnShelf(await saveBook(book.open_library_id), next); setType(next) } catch (e) { toast(errorText(e), 'bad') } finally { setSaving(false) }
  }
  return (
    <View style={{ flexDirection: 'row', gap: 16, paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line, opacity: busy || saving ? 0.55 : 1 }}>
      <Pressable role="link" aria-label={book.title} onPress={() => open(book)}><Cover src={book.cover_url} title={book.title} authors={book.authors} width={84} /></Pressable>
      <View style={{ flex: 1, gap: 3 }}>
        <T kind="h3" numberOfLines={2} onPress={() => open(book)}>{book.title}</T>
        <T kind="small" numberOfLines={1}>{authorsText(book.authors)}{book.publish_year ? `, ${book.publish_year}` : ''}</T>
        <View style={{ marginTop: 8 }}><Chips small items={SHELVES.map(s => ({ value: s.type, label: s.label }))} value={type} onPress={add} /></View>
      </View>
    </View>
  )
}
