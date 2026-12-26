'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { authorsText, Book, Recommendation, SearchBook, searchBooks, ShelfEntry } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import ProgressEditor from '@/components/ProgressEditor'
import { ResultBook, Shelf, ShelfBook, ShelfSkeleton } from '@/components/Shelf'
import { Cover, Glow } from '@/components/ui'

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

/** Loads its books only when it is about to scroll into view. */
function GenreShelf({ title, query, onShelved }: { title: string; query: string; onShelved: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const [books, setBooks] = useState<SearchBook[] | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      searchBooks(query, 12).then(setBooks).catch(() => setBooks([]))
    }, { rootMargin: '300px' })
    seen.observe(el)
    return () => seen.disconnect()
  }, [query])

  if (books?.length === 0) return null
  return (
    <section className="section" ref={ref}>
      <div className="section-head">
        <h2>{title}</h2>
        <Link className="text-link small" href={`/search?q=${encodeURIComponent(query)}`}>See more</Link>
      </div>
      {books ? <Shelf label={title}>{books.map(b => <ResultBook key={b.open_library_id} book={b} onShelved={onShelved} />)}</Shelf> : <ShelfSkeleton />}
    </section>
  )
}

export default function HomePage() {
  const user = useAuthStore(s => s.user)
  const [shelves, setShelves] = useState<ShelfEntry[] | null>(null)
  const [recs, setRecs] = useState<Recommendation[]>([])
  const [pages, setPages] = useState<{ id: string; count: number | null } | null>(null)

  const load = () => {
    api.get('/shelves/').then(r => setShelves(r.data)).catch(() => setShelves(s => s ?? []))
    api.get('/recommendations/').then(r => setRecs(r.data.recommendations || [])).catch(() => {})
  }
  useEffect(load, [])

  const byNewest = (a: ShelfEntry, b: ShelfEntry) => b.created_at.localeCompare(a.created_at)
  const reading = (shelves ?? []).filter(s => s.shelf_type === 'reading').sort((a, b) => b.progress_pages - a.progress_pages || byNewest(a, b))
  const waiting = (shelves ?? []).filter(s => s.shelf_type === 'want_to_read').sort(byNewest)
  const now = reading[0]
  const nowId = now?.book_id

  useEffect(() => {
    if (!nowId) return
    api.get<Book>(`/books/${nowId}`).then(r => setPages({ id: nowId, count: r.data.page_count })).catch(() => {})
  }, [nowId])

  const update = (next: ShelfEntry) => setShelves(all => (all ?? []).map(s => (s.id === next.id ? next : s)))
  const hour = new Date().getHours()
  const name = user?.full_name?.split(' ')[0] || user?.username

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}{name ? `, ${name}` : ''}</h1>
          {shelves && shelves.length > 0 && <p>{reading.length} in progress, {waiting.length} waiting, {shelves.length - reading.length - waiting.length} finished</p>}
        </div>
      </div>

      {shelves === null ? <div className="skel" style={{ height: 300, borderRadius: 20 }} /> : now ? (
        <section className="now" aria-label="Continue reading">
          <Glow src={now.book_cover} />
          <Link href={`/book/${now.book_id}`}><Cover src={now.book_cover} title={now.book_title} authors={now.book_authors} large /></Link>
          <div>
            <p className="small" style={{ color: '#D3D3E0' }}>Continue reading</p>
            <h2><Link href={`/book/${now.book_id}`}>{now.book_title}</Link></h2>
            <p style={{ color: '#C5C5D6', marginBottom: 22 }}>{authorsText(now.book_authors)}</p>
            <ProgressEditor key={`${now.id}-${now.progress_pages}`} shelf={now} pageCount={pages?.id === now.book_id ? pages.count : null} onChange={update} />
          </div>
        </section>
      ) : (
        <section className="now" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <h2>{shelves.length ? 'What are you reading next?' : 'Put your first book on the shelf'}</h2>
            <p style={{ color: '#C5C5D6', margin: '8px 0 22px', maxWidth: '52ch' }}>Find the book you&rsquo;re reading now and add it to Reading. It will wait for you here with your page saved.</p>
            <Link href="/search" className="btn btn-primary">Find a book</Link>
          </div>
        </section>
      )}

      {reading.length > 1 && (
        <section className="section">
          <div className="section-head"><h2>Also reading</h2><Link href="/dashboard" className="text-link small">Open library</Link></div>
          <Shelf label="Also reading">{reading.slice(1).map(s => (
            <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover}>{s.progress_pages > 0 && <p>Page {s.progress_pages}</p>}</ShelfBook>
          ))}</Shelf>
        </section>
      )}

      {recs.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Picked for you</h2></div>
          <Shelf label="Picked for you">{recs.map(r => (
            <ShelfBook key={r.id} id={r.id} title={r.title} authors={r.authors} cover={r.cover_url}>
              <p style={{ color: 'var(--purple-soft)' }}>{r.reason}</p>
            </ShelfBook>
          ))}</Shelf>
        </section>
      )}

      {waiting.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Waiting on your shelf</h2><Link href="/dashboard" className="text-link small">Open library</Link></div>
          <Shelf label="Waiting on your shelf">{waiting.map(s => <ShelfBook key={s.id} id={s.book_id} title={s.book_title} authors={s.book_authors} cover={s.book_cover} />)}</Shelf>
        </section>
      )}

      {GENRES.map(g => <GenreShelf key={g.title} {...g} onShelved={load} />)}
    </div>
  )
}
