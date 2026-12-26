'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Pencil, Trash2 } from 'lucide-react'
import api from '@/lib/api'
import { errorText, putOnShelf, Review, ShelfEntry, SHELVES, ShelfType } from '@/lib/books'
import { ReviewForm, ReviewText } from '@/components/Reviews'
import { Shelf, ShelfBook, ShelfSkeleton } from '@/components/Shelf'
import { Empty, Stars, Tabs } from '@/components/ui'

const EMPTY_SHELF: Record<ShelfType, string> = {
  reading: 'Nothing in progress. Move a book here when you start it.',
  want_to_read: 'Nothing waiting. Save books here for later.',
  read: 'No finished books yet.',
}
const ORDER: ShelfType[] = ['reading', 'want_to_read', 'read']

export default function LibraryPage() {
  const [tab, setTab] = useState<'shelves' | 'reviews'>('shelves')
  const [shelves, setShelves] = useState<ShelfEntry[] | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewing, setReviewing] = useState<ShelfEntry | null>(null)

  const [editing, setEditing] = useState<string | null>(null)

  const loadReviews = () => { api.get('/reviews/me').then(r => setReviews(r.data)).catch(() => {}) }
  useEffect(() => {
    api.get('/shelves/').then(r => setShelves(r.data)).catch(() => { setShelves([]); toast.error('Your library did not load. Refresh to try again.') })
    loadReviews()
  }, [])

  const move = async (entry: ShelfEntry, value: string) => {
    try {
      if (value === 'remove') {
        if (!confirm(`Remove "${entry.book_title}" from your library?`)) return
        await api.delete(`/shelves/${entry.id}`)
        setShelves(all => all!.filter(s => s.id !== entry.id))
        toast.success('Removed from your library')
      } else {
        const next = await putOnShelf(entry.book_id, value as ShelfType, entry)
        setShelves(all => all!.map(s => (s.id === entry.id ? next : s)))
      }
    } catch (e) { toast.error(errorText(e, 'That did not work. Try again.')) }
  }

  const removeReview = async (r: Review) => {
    if (!confirm(`Delete your review of "${r.book_title}"?`)) return
    try {
      await api.delete(`/reviews/${r.id}`)
      setReviews(all => all.filter(x => x.id !== r.id))
      toast.success('Review deleted')
    } catch (e) { toast.error(errorText(e, 'The review was not deleted. Try again.')) }
  }

  const reviewed = new Set(reviews.map(r => r.book_id))

  return (
    <div className="page">
      <div className="page-head"><h1>Your library</h1><Link href="/search" className="btn btn-primary">Add a book</Link></div>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'shelves', label: 'Shelves', count: shelves?.length ?? 0 }, { key: 'reviews', label: 'Reviews', count: reviews.length }]} />

      {tab === 'shelves' && (shelves === null ? <ShelfSkeleton /> : shelves.length === 0 ? (
        <Empty title="Your shelves are empty" action={<Link href="/search" className="btn btn-primary">Find a book</Link>}>Search for something you&rsquo;ve read or want to read, then add it to a shelf.</Empty>
      ) : ORDER.map((type, i) => {
        const books = shelves.filter(s => s.shelf_type === type)
        const label = SHELVES.find(s => s.type === type)!.label
        return (
          <section key={type} className={i ? 'section' : undefined}>
            <div className="section-head"><h2>{label} <span className="muted" style={{ fontWeight: 400 }}>{books.length}</span></h2></div>
            {books.length === 0 ? <p className="muted">{EMPTY_SHELF[type]}</p> : (
              <Shelf label={label}>{books.map(s => (
                <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover}>
                  {type === 'reading' && s.progress_pages > 0 && <p>Page {s.progress_pages}</p>}
                  <select className="select" data-on="true" aria-label={`Move ${s.book_title}`} value={type} onChange={e => move(s, e.target.value)}>
                    {SHELVES.map(o => <option key={o.type} value={o.type}>{o.label}</option>)}
                    <option value="remove">Remove</option>
                  </select>
                  {type === 'read' && !reviewed.has(s.book_id) && <button type="button" className="btn btn-sm" style={{ width: '100%', marginTop: 8 }} onClick={() => { setReviewing(s); setTab('reviews') }}>Review</button>}
                </ShelfBook>
              ))}</Shelf>
            )}
          </section>
        )
      }))}

      {tab === 'reviews' && (
        <div style={{ maxWidth: 780 }}>
          {reviewing && <ReviewForm key={reviewing.id} bookId={reviewing.book_id} title={reviewing.book_title} onDone={() => { setReviewing(null); loadReviews() }} onCancel={() => setReviewing(null)} />}
          {reviews.length === 0 ? (!reviewing && <Empty title="No reviews yet">Finish a book, then choose Review under it on your Read shelf.</Empty>) : (
            <div className="rows">{reviews.map(r => editing === r.id ? (
              <ReviewForm key={r.id} bookId={r.book_id} title={r.book_title} review={r} onDone={() => { setEditing(null); loadReviews() }} onCancel={() => setEditing(null)} />
            ) : (
              <article key={r.id}>
                <div className="row" style={{ alignItems: 'start' }}>
                  <div className="grow">
                    <h3><Link href={`/book/${r.book_id}`}>{r.book_title}</Link></h3>
                    <div className="row" style={{ marginTop: 5 }}><Stars value={r.rating} /><span className="small muted">{new Date(r.created_at).toLocaleDateString()}</span></div>
                  </div>
                  <button type="button" className="icon-btn" aria-label={`Edit review of ${r.book_title}`} onClick={() => setEditing(r.id)}><Pencil size={18} /></button>
                  <button type="button" className="icon-btn" aria-label={`Delete review of ${r.book_title}`} onClick={() => removeReview(r)}><Trash2 size={18} /></button>
                </div>
                <ReviewText review={r} />
              </article>
            ))}</div>
          )}
        </div>
      )}
    </div>
  )
}
