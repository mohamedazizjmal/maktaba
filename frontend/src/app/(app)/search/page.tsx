'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SearchBook, searchBooks } from '@/lib/books'
import { ResultBook } from '@/components/Shelf'
import { Empty } from '@/components/ui'

const GENRES = ['Fantasy', 'Science fiction', 'Mystery', 'Romance', 'Self-help', 'History', 'Biography']
const STEP = 15
const MAX = 50 // the API's limit

function Results({ query }: { query: string }) {
  const [limit, setLimit] = useState(STEP)
  const [state, setState] = useState<{ books: SearchBook[]; loaded: number; failed?: boolean }>({ books: [], loaded: 0 })
  const loading = state.loaded !== limit

  useEffect(() => {
    let live = true
    searchBooks(query, limit)
      .then(books => { if (live) setState({ books, loaded: limit }) })
      .catch(() => { if (live) setState(s => ({ books: s.books, loaded: limit, failed: true })) })
    return () => { live = false }
  }, [query, limit])

  if (!loading && state.books.length === 0) {
    return state.failed
      ? <Empty title="Search is not responding">Open Library may be busy. Wait a moment, then search again.</Empty>
      : <Empty title="No books found">Check the spelling, or try the author&rsquo;s name instead.</Empty>
  }
  return (
    <>
      <div className="book-grid" aria-busy={loading}>
        {state.books.map(b => <ResultBook key={b.open_library_id} book={b} />)}
        {loading && Array.from({ length: state.books.length ? 5 : 10 }, (_, i) => (
          <div className="shelf-item" key={i}><div className="shelf-slot"><div className="skel" style={{ height: '88%' }} /></div><div className="shelf-label"><div className="skel" style={{ height: 13 }} /></div></div>
        ))}
      </div>
      {!loading && state.books.length >= limit && limit < MAX && (
        <div style={{ textAlign: 'center', marginTop: 40 }}><button type="button" className="btn" onClick={() => setLimit(Math.min(MAX, limit + STEP))}>Show more books</button></div>
      )}
    </>
  )
}

function SearchPage() {
  const router = useRouter()
  const q = useSearchParams().get('q')?.trim() || ''
  return (
    <div className="page">
      <div className="page-head"><h1>{q ? <>Results for &ldquo;{q}&rdquo;</> : 'Find a book'}</h1></div>
      <div className="chips" style={{ marginBottom: 34 }}>
        {GENRES.map(g => (
          <button key={g} type="button" className="chip" aria-pressed={g.toLowerCase() === q.toLowerCase()} onClick={() => router.push(`/search?q=${encodeURIComponent(g)}`)}>{g}</button>
        ))}
      </div>
      <Results key={q} query={q || 'bestseller fiction'} />
    </div>
  )
}

export default function Page() {
  return <Suspense><SearchPage /></Suspense>
}
