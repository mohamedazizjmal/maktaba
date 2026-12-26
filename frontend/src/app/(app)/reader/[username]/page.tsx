'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText, Reader, Review } from '@/lib/books'
import { ReviewText } from '@/components/Reviews'
import { Shelf, ShelfBook } from '@/components/Shelf'
import { Avatar, Empty, Stars } from '@/components/ui'

interface ShelvedBook { id: string; title: string; authors: string[]; cover_url: string | null }
interface Page extends Reader {
  bio: string | null
  joined: string
  is_me: boolean
  followers_count: number
  following_count: number
  counts: { want_to_read: number; reading: number; read: number }
  reading: ShelvedBook[]
  read: ShelvedBook[]
  reviews: Review[]
}

function ReaderView({ username }: { username: string }) {
  const [page, setPage] = useState<Page | null | 'missing' | 'failed'>(null)

  useEffect(() => {
    api.get(`/social/users/${encodeURIComponent(username)}`).then(r => setPage(r.data))
      .catch(e => setPage(e.response?.status === 404 ? 'missing' : 'failed'))
  }, [username])

  if (page === null) return <div className="page page-narrow"><div className="skel" style={{ height: 200 }} /></div>
  if (page === 'missing') return <div className="page"><Empty title="No reader with that name" action={<Link href="/social" className="btn btn-primary">Find readers</Link>}>They may have closed their account, or the link is wrong.</Empty></div>
  if (page === 'failed') return <div className="page"><Empty title="This reader's page did not load">Check your connection, then refresh.</Empty></div>

  const follow = async () => {
    try {
      const { data } = await api.post(`/social/follow/${page.id}`)
      setPage({ ...page, is_following: data.following, followers_count: page.followers_count + (data.following ? 1 : -1) })
    } catch (e) { toast.error(errorText(e, 'That did not work. Try again.')) }
  }
  const name = page.full_name || page.username

  return (
    <div className="page page-narrow">
      <div className="row stack-s" style={{ gap: 22, alignItems: 'start' }}>
        <Avatar name={name} size={84} />
        <div className="grow">
          <h1>{name}</h1>
          <p className="muted">@{page.username}, here since {new Date(page.joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
          {page.bio && <p className="prose" style={{ marginTop: 12 }}>{page.bio}</p>}
          <div className="facts">
            <span><b>{page.counts.read}</b> read</span>
            <span><b>{page.counts.reading}</b> reading</span>
            <span><b>{page.followers_count}</b> {page.followers_count === 1 ? 'follower' : 'followers'}</span>
            <span><b>{page.following_count}</b> following</span>
          </div>
        </div>
        {page.is_me ? <Link href="/profile" className="btn">Edit profile</Link>
          : <button type="button" className={page.is_following ? 'btn' : 'btn btn-primary'} onClick={follow}>{page.is_following ? 'Unfollow' : 'Follow'}</button>}
      </div>

      {([['Reading now', page.reading], ['Finished', page.read]] as const).map(([title, books]) => books.length > 0 && (
        <section className="section" key={title}>
          <div className="section-head"><h2>{title}</h2></div>
          <Shelf label={title}>{books.map(b => <ShelfBook key={b.id} id={b.id} title={b.title} authors={b.authors} cover={b.cover_url} />)}</Shelf>
        </section>
      ))}

      <section className="section">
        <h2>Reviews</h2>
        {page.reviews.length === 0 ? <p className="muted" style={{ marginTop: 10 }}>No reviews yet.</p> : (
          <div className="rows">{page.reviews.map(r => (
            <article key={r.id}>
              <div className="row"><h3 className="grow"><Link href={`/book/${r.book_id}`}>{r.book_title}</Link></h3><Stars value={r.rating} /></div>
              <ReviewText review={r} />
            </article>
          ))}</div>
        )}
      </section>
    </div>
  )
}

export default function ReaderPage() {
  const username = decodeURIComponent(useParams<{ username: string }>().username)
  return <ReaderView key={username} username={username} />
}
