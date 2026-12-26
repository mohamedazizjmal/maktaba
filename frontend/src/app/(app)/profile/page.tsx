'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import { readerPath, Review, ShelfEntry, SHELVES } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import { AccountSettings, EditProfile } from '@/components/Account'
import { ReviewText } from '@/components/Reviews'
import { Avatar, Stars } from '@/components/ui'

const COLOR = { want_to_read: 'var(--pink)', reading: 'var(--purple)', read: 'var(--indigo)' }

export default function ProfilePage() {
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [shelves, setShelves] = useState<ShelfEntry[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [ready, setReady] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/shelves/'), api.get('/reviews/me')])
      .then(([s, r]) => { setShelves(s.data); setReviews(r.data) })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const counts = SHELVES.map(s => ({ ...s, count: shelves.filter(x => x.shelf_type === s.type).length })).reverse()
  const average = reviews.length ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1) : null

  return (
    <div className="page page-narrow">
      <div className="row stack-s" style={{ gap: 22, marginBottom: 40 }}>
        <Avatar name={user?.full_name || user?.username} size={84} />
        <div className="grow">
          <h1>{user?.full_name || user?.username}</h1>
          <p className="muted">@{user?.username}</p>
          <p className="small muted">{user?.email}</p>
          {user?.bio && <p className="prose" style={{ marginTop: 10 }}>{user.bio}</p>}
          {user && <p className="small" style={{ marginTop: 10 }}><Link href={readerPath(user.username)} className="text-link">See your page as others do</Link></p>}
        </div>
        {!editing && <button type="button" className="btn" onClick={() => setEditing(true)}>Edit profile</button>}
        <button type="button" className="btn" onClick={() => { logout(); router.push('/') }}><LogOut size={17} />Sign out</button>
      </div>

      {editing && <EditProfile onDone={() => setEditing(false)} />}

      {!ready ? <div className="skel" style={{ height: 160 }} /> : (
        <>
          <section>
            <h2 style={{ marginBottom: 18 }}>{shelves.length === 0 ? 'No books yet' : `${shelves.length} ${shelves.length === 1 ? 'book' : 'books'} in your library`}</h2>
            {shelves.length === 0 ? <p className="muted"><Link href="/search" className="text-link">Find a book</Link> to start your library.</p> : (
              <>
                <div style={{ display: 'flex', gap: 3, height: 16, borderRadius: 5, overflow: 'hidden' }} aria-hidden>
                  {counts.filter(c => c.count > 0).map(c => <span key={c.type} style={{ flex: c.count, background: COLOR[c.type] }} />)}
                </div>
                <div className="facts" style={{ gap: '8px 30px' }}>
                  {counts.map(c => <span key={c.type}><i style={{ width: 11, height: 11, borderRadius: 3, background: COLOR[c.type] }} />{c.label} <b>{c.count}</b></span>)}
                </div>
              </>
            )}
          </section>

          <section className="section">
            <div className="section-head"><h2>Your reviews <span className="muted" style={{ fontWeight: 400 }}>{reviews.length}</span></h2>{average && <span className="muted">You give {average} stars on average</span>}</div>
            {reviews.length === 0 ? <p className="muted">Finish a book and tell others what you thought.</p> : (
              <>
                <div className="rows">{reviews.slice(0, 3).map(r => (
                  <article key={r.id}>
                    <div className="row"><h3 className="grow"><Link href={`/book/${r.book_id}`}>{r.book_title}</Link></h3><Stars value={r.rating} /></div>
                    <ReviewText review={r} />
                  </article>
                ))}</div>
                {reviews.length > 3 && <Link href="/dashboard" className="text-link">See all in your library</Link>}
              </>
            )}
          </section>
        </>
      )}

      <AccountSettings />
    </div>
  )
}
