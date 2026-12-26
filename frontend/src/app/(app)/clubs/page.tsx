'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowLeft, SendHorizontal } from 'lucide-react'
import api from '@/lib/api'
import { errorText, Reader, readerPath, ShelfEntry, timeAgo } from '@/lib/books'
import { Avatar, Cover, Empty, Tabs } from '@/components/ui'

interface Club { id: string; name: string; description: string | null; members_count: number; is_member: boolean; is_owner: boolean; is_public: boolean; owner?: Reader; current_book?: { id: string; title: string; cover_url: string | null } | null }
interface Message { id: string; content: string; created_at: string; user?: Reader }

const members = (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`

function ClubChat({ club, onBack }: { club: Club; onBack: () => void }) {
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [text, setText] = useState('')
  const log = useRef<HTMLDivElement>(null)

  // Look for new messages every few seconds while the page is in view
  useEffect(() => {
    const check = () => {
      if (document.hidden) return
      api.get<Message[]>(`/clubs/${club.id}/messages`)
        .then(r => setMessages(old => (old && old.at(-1)?.id === r.data.at(-1)?.id && old.length === r.data.length ? old : r.data)))
        .catch(() => setMessages(old => old ?? []))
    }
    check()
    const timer = setInterval(check, 5000)
    return () => clearInterval(timer)
  }, [club.id])

  // Follow the conversation, unless the reader has scrolled up to earlier messages
  const atEnd = useRef(true)
  useEffect(() => { if (atEnd.current) log.current?.scrollTo({ top: log.current.scrollHeight }) }, [messages])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    try {
      const r = await api.post(`/clubs/${club.id}/messages`, { content: text.trim() })
      atEnd.current = true
      setMessages(m => [...(m ?? []), r.data])
      setText('')
    } catch (err) { toast.error(errorText(err, 'Your message was not sent. Try again.')) }
  }

  return (
    <div className="chat">
      <div className="row" style={{ padding: '16px 0', borderBottom: '1px solid var(--line)' }}>
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Back to clubs"><ArrowLeft size={20} /></button>
        <div className="grow"><h1 style={{ fontSize: '1.2rem' }}>{club.name}</h1><p className="small muted">{members(club.members_count)}</p></div>
      </div>
      <div className="chat-log" ref={log} aria-live="polite" onScroll={e => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}>
        {messages?.length === 0 && <div style={{ margin: 'auto' }}><Empty title="No messages yet">Say hello, or ask what everyone is reading.</Empty></div>}
        {messages?.map(m => (
          <div key={m.id} className="row" style={{ alignItems: 'start' }}>
            <Avatar name={m.user?.username} size={36} />
            <div className="grow"><p className="small"><b>{m.user ? <Link href={readerPath(m.user.username)}>@{m.user.username}</Link> : 'Former member'}</b> <span className="muted">{timeAgo(m.created_at)}</span></p><p style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{m.content}</p></div>
          </div>
        ))}
      </div>
      <form className="composer" onSubmit={send}>
        <input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="Write a message" maxLength={2000} aria-label="Message" />
        <button className="btn btn-primary" style={{ minHeight: 46 }} disabled={!text.trim()} aria-label="Send"><SendHorizontal size={19} /></button>
      </form>
    </div>
  )
}

/** For the owner: pick the club's book, change its details or close it. */
function ManageClub({ club, onChange, onClose }: { club: Club; onChange: () => void; onClose: () => void }) {
  const [books, setBooks] = useState<ShelfEntry[]>([])
  const [form, setForm] = useState({ name: club.name, description: club.description ?? '', is_public: club.is_public, current_book_id: club.current_book?.id ?? '' })
  const [saving, setSaving] = useState(false)
  useEffect(() => { api.get('/shelves/').then(r => setBooks(r.data)).catch(() => {}) }, [])
  const options = books.map(b => ({ id: b.book_id, title: b.book_title }))
  if (club.current_book && !options.some(o => o.id === club.current_book!.id)) options.unshift(club.current_book)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.patch(`/clubs/${club.id}`, { ...form, current_book_id: form.current_book_id || null })
      toast.success('Club saved')
      onChange()
      onClose()
    } catch (err) { toast.error(errorText(err, 'The club was not saved. Try again.')); setSaving(false) }
  }
  const remove = async () => {
    if (!confirm(`Delete ${club.name} and all its messages? This cannot be undone.`)) return
    try { await api.delete(`/clubs/${club.id}`); toast.success('Club deleted'); onChange() }
    catch (err) { toast.error(errorText(err, 'The club was not deleted. Try again.')) }
  }

  return (
    <form className="panel" onSubmit={save} style={{ flexBasis: '100%', marginTop: 6 }}>
      <label className="field"><span>Now reading</span>
        <select className="select" style={{ height: 46, fontSize: '0.95rem' }} value={form.current_book_id} onChange={e => setForm({ ...form, current_book_id: e.target.value })}>
          <option value="">No book chosen</option>
          {options.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
        </select>
        <small className="muted">Choose from the books in your library.</small>
      </label>
      <label className="field"><span>Club name</span><input className="input" required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label className="field"><span>What is it about?</span><textarea className="input" rows={3} maxLength={1000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <label className="check" style={{ marginBottom: 20 }}><input type="checkbox" checked={form.is_public} onChange={e => setForm({ ...form, is_public: e.target.checked })} />Public, so anyone can find and join it</label>
      <div className="actions"><button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save club'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button><button type="button" className="btn btn-danger" onClick={remove}>Delete club</button></div>
    </form>
  )
}

function ClubsPage() {
  const invited = useSearchParams().get('club')
  const [invite, setInvite] = useState<Club | null>(null)
  const [managing, setManaging] = useState<string | null>(null)
  const [tab, setTab] = useState<'discover' | 'mine'>('discover')
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [mine, setMine] = useState<Club[]>([])
  const [open, setOpen] = useState<Club | null>(null)
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', is_public: true })

  const load = () => {
    api.get('/clubs/').then(r => setClubs(r.data)).catch(() => setClubs(c => c ?? []))
    api.get('/clubs/me').then(r => setMine(r.data)).catch(() => {})
  }
  useEffect(load, [])
  useEffect(() => {
    if (invited) api.get<Club>(`/clubs/${invited}`).then(r => setInvite(r.data)).catch(() => toast.error('That club no longer exists.', { id: 'invite' }))
  }, [invited])

  const share = async (club: Club) => {
    const link = `${window.location.origin}/clubs?club=${club.id}`
    try { await navigator.clipboard.writeText(link); toast.success('Invite link copied') }
    catch { prompt('Copy this invite link', link) }
  }

  const join = async (club: Club) => {
    if (club.is_member && !confirm(`Leave ${club.name}?`)) return
    try {
      await api.post(`/clubs/${club.id}/join`)
      toast.success(club.is_member ? `Left ${club.name}` : `Joined ${club.name}`)
      setInvite(null)
      load()
    } catch (err) { toast.error(errorText(err, 'That did not work. Try again.')) }
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await api.post('/clubs/', form)
      toast.success('Club created')
      setCreating(false)
      setForm({ name: '', description: '', is_public: true })
      setTab('mine')
      load()
    } catch (err) { toast.error(errorText(err, 'The club was not created. Try again.')) }
    finally { setSaving(false) }
  }

  if (open) return <ClubChat club={open} onBack={() => setOpen(null)} />
  const list = tab === 'mine' ? mine : clubs

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <h1>Book clubs</h1>
        {!creating && <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>Create a club</button>}
      </div>

      {invite && !invite.is_member && (
        <div className="panel row stack-s" style={{ marginBottom: 30 }}>
          <div className="grow"><h3 style={{ fontSize: '1.12rem' }}>You&rsquo;re invited to {invite.name}</h3><p className="small muted">{members(invite.members_count)}{invite.owner && `, run by @${invite.owner.username}`}</p></div>
          <div className="actions"><button type="button" className="btn btn-primary" onClick={() => join(invite)}>Join</button><button type="button" className="btn" onClick={() => setInvite(null)}>Not now</button></div>
        </div>
      )}

      {creating && (
        <form className="panel" onSubmit={create} style={{ marginBottom: 30 }}>
          <label className="field"><span>Club name</span><input className="input" required autoFocus maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>What is it about?</span><textarea className="input" rows={3} maxLength={1000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label className="check" style={{ marginBottom: 20 }}><input type="checkbox" checked={form.is_public} onChange={e => setForm({ ...form, is_public: e.target.checked })} />Public, so anyone can find and join it</label>
          <div className="actions"><button className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create club'}</button><button type="button" className="btn" onClick={() => setCreating(false)}>Cancel</button></div>
        </form>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'discover', label: 'Discover' }, { key: 'mine', label: 'My clubs', count: mine.length }]} />
      {list === null ? <div className="skel" style={{ height: 100 }} /> : list.length === 0 ? (
        tab === 'mine'
          ? <Empty title="You haven't joined a club" action={<button type="button" className="btn btn-primary" onClick={() => setTab('discover')}>Discover clubs</button>}>Join one to read together and use its group chat.</Empty>
          : <Empty title="No clubs yet">Create the first one and invite your friends to join.</Empty>
      ) : (
        <div className="rows">{list.map(c => (
          <article key={c.id} className="row" style={{ flexWrap: 'wrap', alignItems: 'start', padding: '24px 0' }}>
            {c.current_book && <div style={{ width: 62, flex: 'none' }}><Cover src={c.current_book.cover_url} title={c.current_book.title} /></div>}
            <div className="grow" style={{ minWidth: 200 }}>
              <h3 style={{ fontSize: '1.12rem' }}>{c.name}</h3>
              <p className="small muted">{members(c.members_count)}{c.owner && `, run by ${c.is_owner ? 'you' : `@${c.owner.username}`}`}{!c.is_public && ', private'}</p>
              {c.description && <p style={{ marginTop: 8, color: '#D3D3E0' }}>{c.description}</p>}
              {c.current_book && <p className="small" style={{ marginTop: 8 }}>Now reading <Link href={`/book/${c.current_book.id}`}><b>{c.current_book.title}</b></Link></p>}
            </div>
            <div className="actions">
              {c.is_member && <button type="button" className="btn btn-sm btn-primary" onClick={() => setOpen(c)}>Open chat</button>}
              {c.is_member && <button type="button" className="btn btn-sm" onClick={() => share(c)}>Invite</button>}
              {c.is_owner
                ? <button type="button" className="btn btn-sm" aria-expanded={managing === c.id} onClick={() => setManaging(managing === c.id ? null : c.id)}>Manage</button>
                : <button type="button" className={c.is_member ? 'btn btn-sm' : 'btn btn-sm btn-primary'} onClick={() => join(c)}>{c.is_member ? 'Leave' : 'Join'}</button>}
            </div>
            {managing === c.id && <ManageClub club={c} onChange={load} onClose={() => setManaging(null)} />}
          </article>
        ))}</div>
      )}
    </div>
  )
}

export default function Page() {
  return <Suspense><ClubsPage /></Suspense>
}
