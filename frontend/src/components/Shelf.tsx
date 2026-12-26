'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { authorsText, errorText, putOnShelf, saveBook, SearchBook, SHELVES, ShelfType } from '@/lib/books'
import { Cover } from './ui'

/** Covers standing on a lit ledge. Scrolls sideways when it overflows. */
export function Shelf({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="shelf" role="region" aria-label={label} tabIndex={0}>
      <div className="shelf-track">{children}</div>
    </div>
  )
}

export function ShelfSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div className="shelf" aria-hidden style={{ overflow: 'hidden' }}>
      <div className="shelf-track">
        {Array.from({ length: count }, (_, i) => (
          <div className="shelf-item" key={i}>
            <div className="shelf-slot"><div className="skel" style={{ height: `${78 + (i * 7) % 20}%` }} /></div>
            <div className="shelf-label"><div className="skel" style={{ height: 13, width: '80%' }} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** A book we already store, linking to its page. */
export function ShelfBook({ id, title, authors, cover, children }: { id: string; title: string | null; authors?: string[] | null; cover?: string | null; children?: React.ReactNode }) {
  return (
    <div className="shelf-item">
      <div className="shelf-slot">
        <Link href={`/book/${id}`}><Cover src={cover} title={title} authors={authors} /></Link>
      </div>
      <div className="shelf-label">
        <b className="clamp-2">{title || 'Untitled'}</b>
        <p className="clamp-2">{authorsText(authors)}</p>
        {children}
      </div>
    </div>
  )
}

/** A search result: opening or shelving it saves it first. */
export function ResultBook({ book, onShelved }: { book: SearchBook; onShelved?: () => void }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [type, setType] = useState<ShelfType | ''>('')

  const open = async () => {
    setBusy(true)
    try {
      router.push(`/book/${await saveBook(book.open_library_id)}`)
    } catch (e) {
      toast.error(errorText(e, 'This book could not be opened. Try again.'))
      setBusy(false)
    }
  }

  const add = async (next: ShelfType) => {
    setBusy(true)
    try {
      await putOnShelf(await saveBook(book.open_library_id), next)
      setType(next)
      onShelved?.()
    } catch (e) {
      toast.error(errorText(e, 'This book could not be added. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="shelf-item" aria-busy={busy} style={{ opacity: busy ? 0.6 : 1 }}>
      <div className="shelf-slot">
        <button type="button" onClick={open} disabled={busy}><Cover src={book.cover_url} title={book.title} authors={book.authors} /></button>
      </div>
      <div className="shelf-label">
        <b className="clamp-2">{book.title}</b>
        <p className="clamp-2">{authorsText(book.authors)}</p>
        <select className="select" aria-label={`Add ${book.title} to a shelf`} value={type} data-on={!!type} disabled={busy} onChange={e => add(e.target.value as ShelfType)}>
          <option value="" disabled>Add to shelf</option>
          {SHELVES.map(s => <option key={s.type} value={s.type}>{s.label}</option>)}
        </select>
      </div>
    </div>
  )
}
