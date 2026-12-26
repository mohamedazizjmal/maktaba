'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText, putOnShelf, ShelfEntry } from '@/lib/books'
import { Bar } from './ui'

/** Current page, with a bar when the book's length is known. */
export default function ProgressEditor({ shelf, pageCount, onChange }: { shelf: ShelfEntry; pageCount?: number | null; onChange: (s: ShelfEntry) => void }) {
  const [page, setPage] = useState(String(shelf.progress_pages))
  const [saving, setSaving] = useState(false)
  const value = Math.floor(Number(page))
  const valid = page.trim() !== '' && Number.isFinite(value) && value >= 0 && (!pageCount || value <= pageCount)

  const run = async (job: () => Promise<ShelfEntry>) => {
    setSaving(true)
    try {
      onChange(await job())
    } catch (e) {
      toast.error(errorText(e, 'Your progress was not saved. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    run(async () => {
      const res = await api.patch(`/shelves/${shelf.id}`, { progress_pages: value })
      toast.success(`Saved at page ${value}`)
      return res.data
    })
  }

  return (
    <div>
      {pageCount ? (
        <div style={{ maxWidth: 440, marginBottom: 14 }}>
          <Bar percent={(shelf.progress_pages / pageCount) * 100} label="Reading progress" />
        </div>
      ) : null}
      <form className="progress" onSubmit={save}>
        <label className="small" htmlFor={`page-${shelf.id}`}>On page</label>
        <input id={`page-${shelf.id}`} className="input" type="number" inputMode="numeric" min={0} max={pageCount || undefined} value={page} onChange={e => setPage(e.target.value)} />
        {pageCount ? <span className="small muted">of {pageCount}</span> : null}
        <button className="btn btn-primary" disabled={saving || !valid || value === shelf.progress_pages}>Save page</button>
        <button type="button" className="btn" disabled={saving} onClick={() => run(() => putOnShelf(shelf.book_id, 'read', shelf))}>I finished it</button>
      </form>
    </div>
  )
}
