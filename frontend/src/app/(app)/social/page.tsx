'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText, Reader, readerPath, timeAgo } from '@/lib/books'
import { Avatar, Cover, Empty, Tabs } from '@/components/ui'

interface Activity { id: string; user: Reader; activity_type: string; book_id: string | null; book_title: string | null; book_cover: string | null; created_at: string }

const VERB: Record<string, string> = {
  added_to_shelf: 'wants to read',
  wrote_review: 'reviewed',
  started_reading: 'started reading',
  finished_reading: 'finished',
}

function ReaderRow({ reader, following, onToggle }: { reader: Reader; following: boolean; onToggle: () => void }) {
  return (
    <div className="row">
      <Avatar name={reader.username} size={46} />
      <Link href={readerPath(reader.username)} className="grow"><b>{reader.full_name || reader.username}</b><p className="small muted">@{reader.username}</p></Link>
      <button type="button" className={following ? 'btn btn-sm' : 'btn btn-sm btn-primary'} onClick={onToggle}>{following ? 'Unfollow' : 'Follow'}</button>
    </div>
  )
}

export default function SocialPage() {
  const [tab, setTab] = useState<'feed' | 'discover' | 'following' | 'followers'>('feed')
  const [feed, setFeed] = useState<Activity[] | null>(null)
  const [following, setFollowing] = useState<Reader[]>([])
  const [followers, setFollowers] = useState<Reader[]>([])
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Reader[] | null>(null)

  const load = () => {
    api.get('/social/feed').then(r => setFeed(r.data)).catch(() => setFeed(f => f ?? []))
    api.get('/social/following').then(r => setFollowing(r.data)).catch(() => {})
    api.get('/social/followers').then(r => setFollowers(r.data)).catch(() => {})
  }
  useEffect(load, [])

  const find = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    try { setResults((await api.get('/social/users/search', { params: { q: query.trim() } })).data) }
    catch (err) { toast.error(errorText(err, 'Search did not work. Try again.')) }
  }

  const toggle = async (reader: Reader) => {
    try {
      const { data } = await api.post(`/social/follow/${reader.id}`)
      setResults(r => r && r.map(x => (x.id === reader.id ? { ...x, is_following: data.following } : x)))
      toast.success(data.following ? `Following @${reader.username}` : `Unfollowed @${reader.username}`)
      load()
    } catch (err) { toast.error(errorText(err, 'That did not work. Try again.')) }
  }

  const findButton = <button type="button" className="btn btn-primary" onClick={() => setTab('discover')}>Find readers</button>

  return (
    <div className="page page-narrow">
      <div className="page-head"><h1>Social</h1></div>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'feed', label: 'Activity' }, { key: 'discover', label: 'Find readers' }, { key: 'following', label: 'Following', count: following.length }, { key: 'followers', label: 'Followers', count: followers.length }]} />

      {tab === 'feed' && (feed === null ? <div className="skel" style={{ height: 90 }} /> : feed.length === 0
        ? <Empty title="It's quiet here" action={findButton}>Follow other readers to see what they start, finish and review.</Empty>
        : <div className="rows">{feed.map(a => (
            <article key={a.id} className="row">
              <Avatar name={a.user?.username} />
              <div className="grow">
                <p><b><Link href={readerPath(a.user?.username)}>@{a.user?.username}</Link></b> <span className="muted">{VERB[a.activity_type] ?? 'updated'}</span> {a.book_id ? <Link href={`/book/${a.book_id}`} style={{ fontWeight: 600 }}>{a.book_title}</Link> : <b>{a.book_title}</b>}</p>
                <p className="small muted">{timeAgo(a.created_at)}</p>
              </div>
              <div style={{ width: 46, flex: 'none' }}><Cover src={a.book_cover} title={a.book_title} /></div>
            </article>
          ))}</div>)}

      {tab === 'discover' && (
        <>
          <form className="row" onSubmit={find} style={{ marginBottom: 14 }}>
            <input className="input grow" value={query} onChange={e => setQuery(e.target.value)} placeholder="Name or username" aria-label="Search readers by name or username" />
            <button className="btn btn-primary" style={{ minHeight: 46 }}>Search</button>
          </form>
          {results?.length === 0 && <Empty title="No reader with that name">You can type part of a name, so try fewer letters.</Empty>}
          <div className="rows">{results?.map(r => <ReaderRow key={r.id} reader={r} following={!!r.is_following} onToggle={() => toggle(r)} />)}</div>
        </>
      )}

      {tab === 'following' && (following.length === 0
        ? <Empty title="You're not following anyone" action={findButton}>Search for a friend by username to get started.</Empty>
        : <div className="rows">{following.map(r => <ReaderRow key={r.id} reader={r} following onToggle={() => toggle(r)} />)}</div>)}

      {tab === 'followers' && (followers.length === 0
        ? <Empty title="No followers yet">Post a review or join a club, and other readers will find you.</Empty>
        : <div className="rows">{followers.map(r => <ReaderRow key={r.id} reader={r} following={!!r.is_following} onToggle={() => toggle(r)} />)}</div>)}
    </div>
  )
}
