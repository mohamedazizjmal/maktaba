import { useState } from 'react'
import { TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import api from '../lib/api'
import { errorText, putOnShelf, Review, ShelfEntry } from '../lib/books'
import { toast } from '../lib/toast'
import { C } from '../lib/theme'
import { Bar, Button, Check, Field, Panel, S, Stars, T } from './ui'

/** Current page, with a bar when the book's length is known. */
export function ProgressEditor({ shelf, pageCount, onChange }: { shelf: ShelfEntry; pageCount?: number | null; onChange: (s: ShelfEntry) => void }) {
  const [page, setPage] = useState(String(shelf.progress_pages))
  const [saving, setSaving] = useState(false)
  const value = Number(page)
  const valid = /^\d{1,6}$/.test(page) && (!pageCount || value <= pageCount)

  const run = async (job: () => Promise<ShelfEntry>) => {
    setSaving(true)
    try { onChange(await job()) } catch (e) { toast(errorText(e, 'Your progress was not saved. Try again.'), 'bad') } finally { setSaving(false) }
  }
  const save = () => {
    if (!valid || value === shelf.progress_pages) return
    run(async () => {
      const { data } = await api.patch(`/shelves/${shelf.id}`, { progress_pages: value })
      toast(`Saved at page ${value}`)
      return data
    })
  }

  return (
    <View style={{ gap: 14 }}>
      {!!pageCount && <Bar percent={(shelf.progress_pages / pageCount) * 100} label="Reading progress" />}
      <View style={S.row}>
        <T kind="small" style={{ color: C.soft }}>On page</T>
        <TextInput aria-label="Page you are on" value={page} onChangeText={setPage} onSubmitEditing={save} keyboardType="number-pad" returnKeyType="done" selectTextOnFocus maxLength={6} style={[S.input, { width: 84, textAlign: 'center' }]} />
        {!!pageCount && <T kind="small">of {pageCount}</T>}
      </View>
      <View style={[S.row, { gap: 10 }]}>
        <Button primary style={{ flex: 1, paddingHorizontal: 8 }} busy={saving} disabled={!valid || value === shelf.progress_pages} onPress={save}>Save page</Button>
        <Button style={{ flex: 1, paddingHorizontal: 8 }} disabled={saving} onPress={() => run(() => putOnShelf(shelf.book_id, 'read'))}>I finished it</Button>
      </View>
    </View>
  )
}

export function ReviewForm({ bookId, title, review, onDone, onCancel }: { bookId: string; title?: string | null; review?: Review; onDone: () => void; onCancel: () => void }) {
  const [rating, setRating] = useState(review?.rating ?? 5)
  const [content, setContent] = useState(review?.content ?? '')
  const [spoiler, setSpoiler] = useState(review?.contains_spoiler ?? false)
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    setSaving(true)
    const form = { rating, content, contains_spoiler: spoiler }
    try {
      if (review) await api.patch(`/reviews/${review.id}`, form)
      else await api.post('/reviews/', { book_id: bookId, ...form })
      toast(review ? 'Review saved' : 'Review posted')
      onDone()
    } catch (e) { toast(errorText(e, 'Your review was not saved. Try again.'), 'bad') } finally { setSaving(false) }
  }
  return (
    <Panel style={{ marginVertical: 14 }}>
      <T kind="h3">{title ? `Your review of ${title}` : 'Your review'}</T>
      <View style={{ marginLeft: -7, marginVertical: 8 }}><Stars value={rating} onChange={setRating} size={29} /></View>
      <Field label="What did you think?" multiline maxLength={5000} value={content} onChangeText={setContent} />
      <Check value={spoiler} onChange={setSpoiler}>This review contains spoilers</Check>
      <View style={[S.row, { gap: 10 }]}><Button primary busy={saving} onPress={submit}>{review ? 'Save review' : 'Post review'}</Button><Button onPress={onCancel}>Cancel</Button></View>
    </Panel>
  )
}

/** Spoiler reviews stay hidden until asked for. */
export function ReviewText({ review }: { review: Review }) {
  const [shown, setShown] = useState(!review.contains_spoiler)
  if (!review.content) return review.contains_spoiler ? <T kind="small">Marked as a spoiler</T> : null
  if (!shown) return <Button small icon="eye-off-outline" style={{ alignSelf: 'flex-start', marginTop: 10 }} onPress={() => setShown(true)}>Contains spoilers. Show anyway</Button>
  return <T kind="soft" style={{ marginTop: 8 }}>{review.content}</T>
}

/** A review under the title of its book. */
export function BookReview({ review, children }: { review: Review; children?: React.ReactNode }) {
  const router = useRouter()
  return (
    <View style={S.item}>
      <T kind="h3" role="link" onPress={() => router.push(`/book/${review.book_id}`)}>{review.book_title}</T>
      <View style={[S.row, { marginTop: 6 }]}><Stars value={review.rating} /><T kind="small">{new Date(review.created_at).toLocaleDateString()}</T></View>
      <ReviewText key={review.content} review={review} />
      {children}
    </View>
  )
}
