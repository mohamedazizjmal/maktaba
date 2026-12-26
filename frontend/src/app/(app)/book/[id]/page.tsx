'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { BookOpen, Calendar, MessageCircleQuestion } from 'lucide-react'
import api from '@/lib/api'
import { authorsText, Book, cleanDescription, errorText, putOnShelf, readerPath, Recommendation, Review, ShelfEntry, SHELVES, ShelfType } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import ProgressEditor from '@/components/ProgressEditor'
import { ReviewForm, ReviewText } from '@/components/Reviews'
import { Shelf, ShelfBook } from '@/components/Shelf'
import { Avatar, Cover, Empty, Glow, Stars } from '@/components/ui'

function BookView({ bookId }: { bookId: string }) {
  const user = useAuthStore(s => s.user)
  const [book, setBook] = useState<Book | null | undefined>(undefined)
  const [reviews, setReviews] = useState<Review[]>([])
  const [shelf, setShelf] = useState<ShelfEntry | null>(null)
  const [similar, setSimilar] = useState<Recommendation[]>([])
  const [writing, setWriting] = useState(false)
  const signedIn = !!user

  const load = useCallback(() => {
    api.get(`/books/${bookId}`).then(r => setBook(r.data)).catch(() => setBook(null))
    api.get(`/reviews/book/${bookId}`).then(r => setReviews(r.data)).catch(() => {})
  }, [bookId])

  useEffect(load, [load])
  useEffect(() => { if (book) document.title = `${book.title} | Maktaba` }, [book])
  useEffect(() => {
    if (!signedIn) return
    api.get<ShelfEntry[]>('/shelves/').then(r => setShelf(r.data.find(s => s.book_id === bookId) ?? null)).catch(() => {})
    api.get(`/recommendations/similar/${bookId}`).then(r => setSimilar(r.data.similar || [])).catch(() => {})
  }, [bookId, signedIn])

  const choose = async (type: ShelfType) => {
    if (shelf?.shelf_type === type) return
    try { setShelf(await putOnShelf(bookId, type, shelf)) }
    catch (e) { toast.error(errorText(e, 'The book was not moved. Try again.')) }
  }

  if (book === undefined) return <div className="page"><div className="skel" style={{ height: 440, borderRadius: 20 }} /></div>
  if (book === null) return <div className="page"><Empty title="This book isn't here" action={<Link href="/search" className="btn btn-primary">Find a book</Link>}>It may have been removed, or the link is wrong.</Empty></div>

  const mine = reviews.find(r => r.username === user?.username)
  const removeReview = async () => {
    if (!mine || !confirm('Delete your review?')) return
    try { await api.delete(`/reviews/${mine.id}`); toast.success('Review deleted'); load() }
    catch (e) { toast.error(errorText(e, 'The review was not deleted. Try again.')) }
  }

  return (
    <div className="page">
      <section className="book-hero">
        <Glow src={book.cover_url} />
        <Cover src={book.cover_url} title={book.title} authors={book.authors} large />
        <div>
          <h1>{book.title}</h1>
          <p style={{ fontSize: '1.15rem', marginTop: 10, color: '#DADAE6' }}>{authorsText(book.authors)}</p>
          <div className="facts">
            {book.publish_year && <span><Calendar size={16} />{book.publish_year}</span>}
            {book.page_count && <span><BookOpen size={16} />{book.page_count} pages</span>}
            {book.average_rating > 0 && <span><Stars value={Math.round(book.average_rating)} />{book.average_rating.toFixed(1)} from {book.ratings_count} {book.ratings_count === 1 ? 'rating' : 'ratings'}</span>}
          </div>
          {!!book.genres?.length && <p className="small" style={{ color: '#C5C5D6', marginBottom: 18 }}>{book.genres.slice(0, 4).join(', ')}</p>}

          {signedIn ? (
            <>
              <div className="seg" role="group" aria-label="Shelf">
                {SHELVES.map(s => <button key={s.type} type="button" aria-pressed={shelf?.shelf_type === s.type} onClick={() => choose(s.type)}>{s.label}</button>)}
              </div>
              {shelf?.shelf_type === 'reading' && <div style={{ marginTop: 22 }}><ProgressEditor key={`${shelf.id}-${shelf.progress_pages}`} shelf={shelf} pageCount={book.page_count} onChange={setShelf} /></div>}
              <div style={{ marginTop: 20 }}><Link href={`/chat?book=${bookId}`} className="btn"><MessageCircleQuestion size={18} />Ask AI about this book</Link></div>
            </>
          ) : <Link href="/register" className="btn btn-primary">Create an account to shelve this</Link>}
        </div>
      </section>

      {book.description && <section className="section"><h2 style={{ marginBottom: 12 }}>About this book</h2><p className="prose">{cleanDescription(book.description)}</p></section>}

      <section className="section" style={{ maxWidth: 780 }}>
        <div className="section-head" style={{ alignItems: 'center' }}>
          <h2>Reviews <span className="muted" style={{ fontWeight: 400 }}>{reviews.length}</span></h2>
          {signedIn && !mine && !writing && <button type="button" className="btn" onClick={() => setWriting(true)}>Write a review</button>}
        </div>
        {writing && <ReviewForm bookId={bookId} review={mine} onDone={() => { setWriting(false); load() }} onCancel={() => setWriting(false)} />}
        {reviews.length === 0 ? <p className="muted">No one has reviewed this book yet.</p> : (
          <div className="rows">{reviews.filter(r => !(writing && r === mine)).map(r => (
            <article key={r.id}>
              <div className="row">
                <Avatar name={r.username} />
                <div className="grow"><b>{signedIn ? <Link href={readerPath(r.username)}>@{r.username}</Link> : `@${r.username}`}</b><div><Stars value={r.rating} size={15} /></div></div>
                <span className="small muted">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
              <ReviewText key={r.content} review={r} />
              {r === mine && <div className="actions" style={{ marginTop: 12 }}><button type="button" className="btn btn-sm" onClick={() => setWriting(true)}>Edit</button><button type="button" className="btn btn-sm btn-quiet" onClick={removeReview}>Delete</button></div>}
            </article>
          ))}</div>
        )}
      </section>

      {similar.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Similar books</h2></div>
          <Shelf label="Similar books">{similar.map(b => <ShelfBook key={b.id} id={b.id} title={b.title} authors={b.authors} cover={b.cover_url} />)}</Shelf>
        </section>
      )}
    </div>
  )
}

export default function BookPage() {
  const { id } = useParams<{ id: string }>()
  return <BookView key={id} bookId={id} />
}
