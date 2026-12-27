import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { ProgressEditor } from '../../components/Reading'
import { ResultShelf, Shelf, ShelfBook } from '../../components/Shelf'
import { Button, Cover, Failed, Loading, Screen, Section, SlowNote, T, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { authorsText, Book, Recommendation, SearchBook, searchBooks, ShelfEntry, useLoad } from '../../lib/books'
import { C } from '../../lib/theme'
import { useAuthStore } from '../../store/authStore'

const GENRES = [
  { title: 'Trending', query: 'bestseller 2024' },
  { title: 'Science fiction', query: 'science fiction' },
  { title: 'Mystery and thriller', query: 'mystery thriller' },
  { title: 'Philosophy', query: 'philosophy stoicism' },
  { title: 'Self development', query: 'self help productivity' },
  { title: 'Fantasy', query: 'fantasy epic' },
  { title: 'Romance', query: 'romance novel' },
  { title: 'History', query: 'history biography' },
]
// The list drops shelves far off screen, so remember what they held
const kept = new Map<string, SearchBook[]>()

function GenreShelf({ title, query }: { title: string; query: string }) {
  const router = useRouter()
  const [books, setBooks] = useState(kept.get(query))
  useEffect(() => {
    if (kept.has(query)) return
    let live = true
    searchBooks(query, 12).then(b => { kept.set(query, b); if (live) setBooks(b) }).catch(() => { if (live) setBooks([]) })
    return () => { live = false }
  }, [query])
  if (books?.length === 0) return null
  return (
    <Section title={title} action={<TextLink onPress={() => router.push({ pathname: '/search', params: { q: query } })}>See more</TextLink>}>
      {books ? <ResultShelf books={books} /> : <View style={{ height: 250 }}><Loading /></View>}
    </Section>
  )
}

export default function Home() {
  const router = useRouter()
  const user = useAuthStore(s => s.user)
  const [shelves, setShelves] = useState<ShelfEntry[] | null>(null)
  const [recs, setRecs] = useState<Recommendation[]>([])
  const [pages, setPages] = useState<{ id: string; count: number | null } | null>(null)

  const load = useCallback(async () => {
    api.get('/recommendations/').then(r => setRecs(r.data.recommendations || [])).catch(() => {})
    setShelves((await api.get('/shelves/')).data)
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)

  const byNewest = (a: ShelfEntry, b: ShelfEntry) => b.created_at.localeCompare(a.created_at)
  const reading = (shelves ?? []).filter(s => s.shelf_type === 'reading').sort((a, b) => b.progress_pages - a.progress_pages || byNewest(a, b))
  const waiting = (shelves ?? []).filter(s => s.shelf_type === 'want_to_read').sort(byNewest)
  const now = reading[0]
  const nowId = now?.book_id
  useEffect(() => {
    if (nowId) api.get<Book>(`/books/${nowId}`).then(r => setPages({ id: nowId, count: r.data.page_count })).catch(() => {})
  }, [nowId])

  const hour = new Date().getHours()
  const name = user?.full_name?.split(' ')[0] || user?.username
  const library = <TextLink onPress={() => router.navigate('/library')}>Open library</TextLink>

  const top = (
    <View>
      <T kind="h1">Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}{name ? `, ${name}` : ''}</T>
      {!!shelves?.length && <T style={{ color: C.muted, marginTop: 4 }}>{reading.length} in progress, {waiting.length} waiting, {shelves.length - reading.length - waiting.length} finished</T>}

      {shelves === null ? (failed ? <Failed onRetry={refresh} /> : <><Loading /><SlowNote busy /></>) : (
        <LinearGradient colors={['#312E81', '#4C1D95', '#2A1B4E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 18, marginTop: 20 }}>
          {now ? (
            <>
              <Pressable role="link" aria-label={now.book_title ?? 'Book'} onPress={() => router.push(`/book/${now.book_id}`)} style={{ flexDirection: 'row', gap: 16, marginBottom: 18 }}>
                <Cover src={now.book_cover} title={now.book_title} authors={now.book_authors} width={104} />
                <View style={{ flex: 1, justifyContent: 'center', gap: 4 }}>
                  <T kind="small" style={{ color: C.soft }}>Continue reading</T>
                  <T kind="h2" numberOfLines={4}>{now.book_title}</T>
                  <T kind="small" numberOfLines={2} style={{ color: '#C5C5D6' }}>{authorsText(now.book_authors)}</T>
                </View>
              </Pressable>
              <ProgressEditor key={`${now.id}-${now.progress_pages}`} shelf={now} pageCount={pages?.id === now.book_id ? pages.count : null} onChange={next => setShelves(all => all!.map(s => (s.id === next.id ? next : s)))} />
            </>
          ) : (
            <>
              <T kind="h2">{shelves.length ? 'What are you reading next?' : 'Put your first book on the shelf'}</T>
              <T style={{ color: '#C5C5D6', marginTop: 8, marginBottom: 18 }}>Find the book you’re reading now and add it to Reading. It will wait for you here with your page saved.</T>
              <Button primary icon="search" onPress={() => router.push('/search')}>Find a book</Button>
            </>
          )}
        </LinearGradient>
      )}

      {reading.length > 1 && <Section title="Also reading" action={library}><Shelf>{reading.slice(1).map(s => <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover}>{s.progress_pages > 0 && <T kind="small">Page {s.progress_pages}</T>}</ShelfBook>)}</Shelf></Section>}
      {recs.length > 0 && <Section title="Picked for you"><Shelf>{recs.map(r => <ShelfBook key={r.id} id={r.id} title={r.title} authors={r.authors} cover={r.cover_url}><T kind="small" style={{ color: C.purpleSoft, fontSize: 13 }}>{r.reason}</T></ShelfBook>)}</Shelf></Section>}
      {waiting.length > 0 && <Section title="Waiting on your shelf" action={library}><Shelf>{waiting.map(s => <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover} />)}</Shelf></Section>}
    </View>
  )

  return (
    <Screen fixed>
      <FlatList data={GENRES} keyExtractor={g => g.title} renderItem={({ item }) => <GenreShelf {...item} />} ListHeaderComponent={top}
        initialNumToRender={1} maxToRenderPerBatch={1} windowSize={3} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.purpleSoft} colors={[C.purple]} progressBackgroundColor={C.raised} />} />
    </Screen>
  )
}
