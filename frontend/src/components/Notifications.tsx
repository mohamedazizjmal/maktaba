'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import api from '@/lib/api'
import { timeAgo } from '@/lib/books'

interface Notice { id: string; message: string; is_read: boolean; link: string | null; created_at: string }

export default function Notifications() {
  const [count, setCount] = useState(0)
  const [items, setItems] = useState<Notice[] | null>(null)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const check = () => { if (!document.hidden) api.get('/notifications/unread-count').then(r => setCount(r.data.count)).catch(() => {}) }
    check()
    const timer = setInterval(check, 60_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!open) return
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', click)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [open])

  const toggle = async () => {
    setOpen(!open)
    if (open) return
    try {
      setItems((await api.get('/notifications/')).data)
      if (count > 0) { await api.patch('/notifications/read-all'); setCount(0) }
    } catch { setItems([]) }
  }

  return (
    <div ref={box}>
      <button type="button" className="icon-btn" onClick={toggle} aria-expanded={open} aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}>
        <Bell size={21} />
        {count > 0 && <span className="badge">{count > 9 ? '9+' : count}</span>}
      </button>
      {open && (
        <div className="popover">
          <h3>Notifications</h3>
          {items === null ? <p className="small muted" style={{ padding: '16px 0' }}>Loading…</p>
            : items.length === 0 ? <p className="small muted" style={{ padding: '16px 0' }}>Nothing yet. You will hear about new followers and club members here.</p>
            : <div className="rows">{items.map(n => (
                <div key={n.id} style={{ padding: '12px 0' }}>
                  <p className="small" style={{ fontWeight: n.is_read ? 400 : 600 }}>{n.link ? <Link href={n.link} onClick={() => setOpen(false)}>{n.message}</Link> : n.message}</p>
                  <p className="small muted">{timeAgo(n.created_at)}</p>
                </div>
              ))}</div>}
        </div>
      )}
    </div>
  )
}
