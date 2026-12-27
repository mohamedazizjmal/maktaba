import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { BookReview, ReviewForm } from '../../components/Reading'
import { Shelf, ShelfBook } from '../../components/Shelf'
import { Button, Empty, Failed, Loading, S, Screen, Sheet, T, Tabs } from '../../components/ui'
import api from '../../lib/api'
import { confirm, errorText, putOnShelf, Review, ShelfEntry, shelfLabel, SHELVES, ShelfType, useLoad } from '../../lib/books'
import { toast } from '../../lib/toast'
import { C } from '../../lib/theme'

const EMPTY_SHELF: Record<ShelfType, string> = {
  reading: 'Nothing in progress. Move a book here when you start it.',
  want_to_read: 'Nothing waiting. Save books here for later.',
  read: 'No finished books yet.',
}
const ORDER: ShelfType[] = ['reading', 'want_to_read', 'read']

export default function Library() {
  const router = useRouter()
  const [tab, setTab] = useState<'shelves' | 'reviews'>('shelves')
  const [shelves, setShelves] = useState<ShelfEntry[] | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewing, setReviewing] = useState<ShelfEntry | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [moving, setMoving] = useState<ShelfEntry | null>(null)

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([api.get('/shelves/'), api.get('/reviews/me')])
    setShelves(s.data)
    setReviews(r.data)
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)

  const move = async (entry: ShelfEntry, type: ShelfType) => {
    if (type === entry.shelf_type) return
    try {
      const next = await putOnShelf(entry.book_id, type)
      setShelves(all => all!.map(s => (s.id === entry.id ? next : s)))
    } catch (e) { toast(errorText(e), 'bad') }
  }
  const remove = (entry: ShelfEntry) => confirm('Remove this book?', `“${entry.book_title}” leaves your library, with your saved page.`, 'Remove', async () => {
    try {
      await api.delete(`/shelves/${entry.id}`)
      setShelves(all => all!.filter(s => s.id !== entry.id))
      toast('Removed from your library')
    } catch (e) { toast(errorText(e), 'bad') }
  })
  const removeReview = (r: Review) => confirm('Delete this review?', `Your review of “${r.book_title}” will be gone for good.`, 'Delete', async () => {
    try {
      await api.delete(`/reviews/${r.id}`)
      setReviews(all => all.filter(x => x.id !== r.id))
      toast('Review deleted')
    } catch (e) { toast(errorText(e, 'The review was not deleted. Try again.'), 'bad') }
  })

  if (shelves === null) return <Screen onRefresh={refresh} refreshing={refreshing}>{failed ? <Failed onRetry={refresh} /> : <Loading />}</Screen>
  const reviewed = new Set(reviews.map(r => r.book_id))
  const find = <Button primary icon="search" onPress={() => router.push('/search')}>Find a book</Button>

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'shelves', label: `Shelves ${shelves.length}` }, { key: 'reviews', label: `Reviews ${reviews.length}` }]} />
      {tab === 'shelves' && (shelves.length === 0 ? <Empty title="Your shelves are empty" action={find}>Search for something you’ve read or want to read, then add it to a shelf.</Empty> : ORDER.map((type, i) => {
        const books = shelves.filter(s => s.shelf_type === type)
        return (
          <View key={type} style={{ marginTop: i ? 34 : 0 }}>
            <T kind="h2">{shelfLabel(type)} <T kind="h2" style={{ color: C.muted }}>{books.length}</T></T>
            {books.length === 0 ? <T style={{ color: C.muted, marginTop: 6 }}>{EMPTY_SHELF[type]}</T> : (
              <Shelf>{books.map(s => (
                <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover}>
                  {type === 'reading' && s.progress_pages > 0 && <T kind="small">Page {s.progress_pages}</T>}
                  <View style={{ gap: 8, marginTop: 10 }}>
                    <Button small onPress={() => setMoving(s)}>Move</Button>
                    {type === 'read' && !reviewed.has(s.book_id) && <Button small onPress={() => { setReviewing(s); setTab('reviews') }}>Review</Button>}
                  </View>
                </ShelfBook>
              ))}</Shelf>
            )}
          </View>
        )
      }))}

      {tab === 'reviews' && (
        <>
          {reviewing && <ReviewForm key={reviewing.id} bookId={reviewing.book_id} title={reviewing.book_title} onDone={() => { setReviewing(null); refresh() }} onCancel={() => setReviewing(null)} />}
          {reviews.length === 0 && !reviewing && <Empty title="No reviews yet">Finish a book, then choose Review under it on your Read shelf.</Empty>}
          {reviews.map(r => editing === r.id
            ? <ReviewForm key={r.id} bookId={r.book_id} title={r.book_title} review={r} onDone={() => { setEditing(null); refresh() }} onCancel={() => setEditing(null)} />
            : <BookReview key={r.id} review={r}><View style={[S.row, { marginTop: 12 }]}><Button small onPress={() => setEditing(r.id)}>Edit</Button><Button small onPress={() => removeReview(r)}>Delete</Button></View></BookReview>)}
        </>
      )}
      <Sheet title={moving?.book_title ?? ''} open={!!moving} onClose={() => setMoving(null)} items={moving ? [
        ...SHELVES.map(s => ({ label: s.label, on: s.type === moving.shelf_type, onPress: () => move(moving, s.type) })),
        { label: 'Remove from library', danger: true, onPress: () => remove(moving) },
      ] : []} />
    </Screen>
  )
}
