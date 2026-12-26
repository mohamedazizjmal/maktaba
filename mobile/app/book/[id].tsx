import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { readerPath } from '../../components/People'
import { ProgressEditor, ReviewForm, ReviewText } from '../../components/Reading'
import { Shelf, ShelfBook } from '../../components/Shelf'
import { Avatar, Button, Chips, Cover, Empty, Failed, Loading, S, Screen, Section, Stars, T, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { authorsText, Book, cleanDescription, confirm, count, errorText, putOnShelf, Recommendation, Review, ShelfEntry, SHELVES, ShelfType, statusOf, useLoad } from '../../lib/books'
import { toast } from '../../lib/toast'
import { C } from '../../lib/theme'
import { useAuthStore } from '../../store/authStore'

function BookView({ id }: { id: string }) {
  const router = useRouter()
  const user = useAuthStore(s => s.user)
  const [book, setBook] = useState<Book | null | 'missing'>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [shelf, setShelf] = useState<ShelfEntry | null>(null)
  const [similar, setSimilar] = useState<Recommendation[]>([])
  const [writing, setWriting] = useState(false)
  const [whole, setWhole] = useState(false)

  const load = useCallback(async () => {
    api.get(`/reviews/book/${id}`).then(r => setReviews(r.data)).catch(() => {})
    api.get<ShelfEntry[]>('/shelves/').then(r => setShelf(r.data.find(s => s.book_id === id) ?? null)).catch(() => {})
    api.get(`/recommendations/similar/${id}`).then(r => setSimilar(r.data.similar || [])).catch(() => {})
    try { setBook((await api.get(`/books/${id}`)).data) } catch (e) {
      if (![404, 422].includes(statusOf(e) ?? 0)) throw e
      setBook('missing')
    }
  }, [id])
  const { failed, refreshing, refresh } = useLoad(load)

  if (book === 'missing') return <Screen center><Empty title="This book isn't here" action={<Button primary onPress={() => router.replace('/search')}>Find a book</Button>}>It may have been removed, or the link is wrong.</Empty></Screen>
  if (!book) return <Screen>{failed ? <Failed onRetry={refresh} /> : <Loading />}</Screen>

  const choose = async (type: ShelfType) => {
    if (shelf?.shelf_type === type) return
    try { setShelf(await putOnShelf(id, type)) } catch (e) { toast(errorText(e, 'The book was not moved. Try again.'), 'bad') }
  }
  const mine = reviews.find(r => r.username === user?.username)
  const removeReview = () => confirm('Delete your review?', 'It will be gone for good.', 'Delete', async () => {
    try { await api.delete(`/reviews/${mine!.id}`); toast('Review deleted'); refresh() } catch (e) { toast(errorText(e, 'The review was not deleted. Try again.'), 'bad') }
  })
  const about = book.description ? cleanDescription(book.description) : ''
  const facts = [book.publish_year, book.page_count && count(book.page_count, 'page')].filter(Boolean).join(', ')

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <View style={{ boxShadow: '0 18px 50px rgba(168,85,247,0.4)', borderRadius: 4, marginBottom: 18 }}><Cover src={book.cover_url} title={book.title} authors={book.authors} width={168} /></View>
        <T kind="h1" style={{ textAlign: 'center' }}>{book.title}</T>
        <T style={{ color: '#DADAE6', textAlign: 'center' }}>{authorsText(book.authors)}</T>
        {!!facts && <T kind="small">{facts}</T>}
        {book.average_rating > 0 && <View style={[S.row, { gap: 8 }]}><Stars value={book.average_rating} /><T kind="small">{book.average_rating.toFixed(1)} from {count(book.ratings_count, 'rating')}</T></View>}
        {!!book.genres?.length && <T kind="small" style={{ textAlign: 'center' }}>{book.genres.slice(0, 4).join(', ')}</T>}
      </View>
      <View style={{ marginTop: 24, gap: 18 }}>
        <Chips items={SHELVES.map(s => ({ value: s.type, label: s.label }))} value={shelf?.shelf_type} onPress={choose} />
        {shelf?.shelf_type === 'reading' && <ProgressEditor key={`${shelf.id}-${shelf.progress_pages}`} shelf={shelf} pageCount={book.page_count} onChange={setShelf} />}
        <Button icon="chatbubble-ellipses-outline" onPress={() => router.push(`/ask/${id}`)}>Ask AI about this book</Button>
      </View>

      {!!about && <Section title="About this book"><T kind="soft" numberOfLines={whole ? undefined : 8}>{about}</T>{about.length > 380 && <TextLink onPress={() => setWhole(!whole)}>{whole ? 'Show less' : 'Read more'}</TextLink>}</Section>}

      <Section title={`Reviews ${reviews.length || ''}`} action={!mine && !writing && <Button small onPress={() => setWriting(true)}>Write a review</Button>}>
        {writing && <ReviewForm bookId={id} review={mine} onDone={() => { setWriting(false); refresh() }} onCancel={() => setWriting(false)} />}
        {reviews.length === 0 && !writing && <T style={{ color: C.muted }}>No reviews yet. Yours could be the first.</T>}
        {reviews.filter(r => !(writing && r === mine)).map(r => (
          <View key={r.id} style={S.item}>
            <Pressable role="link" disabled={!r.username} onPress={() => router.push(readerPath(r.username!))} style={S.row}>
              <Avatar name={r.username} size={38} />
              <View style={{ flex: 1 }}><T kind="bold">{r === mine ? 'You' : r.username ? `@${r.username}` : 'Former member'}</T><T kind="small">{new Date(r.created_at).toLocaleDateString()}</T></View>
              <Stars value={r.rating} />
            </Pressable>
            <ReviewText key={r.content} review={r} />
            {r === mine && <View style={[S.row, { marginTop: 12 }]}><Button small onPress={() => setWriting(true)}>Edit</Button><Button small onPress={removeReview}>Delete</Button></View>}
          </View>
        ))}
      </Section>
      {similar.length > 0 && <Section title="Similar books"><Shelf>{similar.map(b => <ShelfBook key={b.id} id={b.id} title={b.title} authors={b.authors} cover={b.cover_url} />)}</Shelf></Section>}
    </Screen>
  )
}

export default function BookPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <BookView key={id} id={id} />
}
