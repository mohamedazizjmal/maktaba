'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { EyeOff } from 'lucide-react'
import api from '@/lib/api'
import { errorText, Review } from '@/lib/books'
import { Stars } from './ui'

export function ReviewForm({ bookId, title, review, onDone, onCancel }: { bookId: string; title?: string | null; review?: Review; onDone: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({ rating: review?.rating ?? 5, content: review?.content ?? '', contains_spoiler: review?.contains_spoiler ?? false })
  const [saving, setSaving] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (review) await api.patch(`/reviews/${review.id}`, form)
      else await api.post('/reviews/', { book_id: bookId, ...form })
      toast.success(review ? 'Review saved' : 'Review posted')
      onDone()
    } catch (err) {
      toast.error(errorText(err, 'Your review was not saved. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="panel" onSubmit={submit} style={{ marginBottom: 26 }}>
      <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>{title ? `Your review of ${title}` : 'Your review'}</h3>
      <Stars value={form.rating} onChange={rating => setForm({ ...form, rating })} />
      <label className="field" style={{ marginTop: 14 }}>
        <span>What did you think?</span>
        <textarea className="input" rows={4} maxLength={5000} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
      </label>
      <label className="check" style={{ marginBottom: 20 }}>
        <input type="checkbox" checked={form.contains_spoiler} onChange={e => setForm({ ...form, contains_spoiler: e.target.checked })} />
        This review contains spoilers
      </label>
      <div className="actions">
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : review ? 'Save review' : 'Post review'}</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

/** Spoiler reviews stay hidden until asked for. */
export function ReviewText({ review }: { review: Review }) {
  const [shown, setShown] = useState(!review.contains_spoiler)
  if (!review.content) return review.contains_spoiler ? <p className="small muted">Marked as a spoiler</p> : null
  if (!shown) {
    return <button type="button" className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => setShown(true)}><EyeOff size={16} /> Contains spoilers. Show anyway</button>
  }
  return <p className="prose" style={{ marginTop: 8 }}>{review.content}</p>
}
