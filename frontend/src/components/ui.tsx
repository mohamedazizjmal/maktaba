'use client'
import { useState } from 'react'
import { Star } from 'lucide-react'
import { authorsText, CLOTHS, hash } from '@/lib/books'

/** A book cover. Books without one get a cloth binding with the title on it. */
export function Cover({ src, title, authors, large = false }: { src?: string | null; title?: string | null; authors?: string[] | null; large?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null)
  const name = title || 'Untitled'
  const url = src && !large ? src.replace('-L.jpg', '-M.jpg') : src
  if (!url || failed === url) {
    return (
      <span className="cover">
        <span className="cloth" style={{ background: CLOTHS[hash(name) % CLOTHS.length] }}>
          <b>{name}</b>
          <small>{authorsText(authors)}</small>
        </span>
      </span>
    )
  }
  return (
    <span className="cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- covers come from Open Library already sized */}
      <img src={url} alt={`Cover of ${name}`} loading={large ? 'eager' : 'lazy'} onError={() => setFailed(url)}
        // Open Library answers with a 1px image when it has no cover
        onLoad={e => { if (e.currentTarget.naturalWidth < 10) setFailed(url) }} />
    </span>
  )
}

export function Glow({ src }: { src?: string | null }) {
  if (!src) return null
  // eslint-disable-next-line @next/next/no-img-element -- blurred backdrop, decorative
  return <img className="glow" src={src.replace('-L.jpg', '-M.jpg')} alt="" aria-hidden />
}

export function Stars({ value, onChange, size = 17 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map(s => <Star key={s} size={size} className={s <= value ? 'on' : ''} />)}
      </span>
    )
  }
  return (
    <span className="stars" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(s => (
        <button key={s} type="button" aria-label={`${s} star${s > 1 ? 's' : ''}`} aria-pressed={s === value} onClick={() => onChange(s)}>
          <Star size={26} className={s <= value ? 'on' : ''} />
        </button>
      ))}
    </span>
  )
}

export function Avatar({ name, size = 42 }: { name?: string | null; size?: number }) {
  const n = name || '?'
  return (
    <span className="avatar" aria-hidden style={{ width: size, height: size, fontSize: size * 0.42, background: CLOTHS[hash(n) % CLOTHS.length] }}>
      {n[0].toUpperCase()}
    </span>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; count?: number }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="tabs">
      {tabs.map(t => (
        <button key={t.key} type="button" className="tab" aria-pressed={t.key === value} onClick={() => onChange(t.key)}>
          {t.label}{t.count !== undefined && <span>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

export function Bar({ percent, label }: { percent: number; label: string }) {
  const p = Math.max(0, Math.min(100, percent))
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${p}%` }} />
    </div>
  )
}
