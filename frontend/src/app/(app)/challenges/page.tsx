'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText, Reader, readerPath } from '@/lib/books'
import Spines from '@/components/Spines'
import { Avatar, Bar, Empty } from '@/components/ui'

interface Challenge { goal: number; books_read: number; progress: number; completed: boolean }
interface Entry extends Challenge { rank: number; user: Reader }

const PRESETS = [5, 10, 12, 20, 24, 30, 50, 100]

export default function GoalsPage() {
  const [challenge, setChallenge] = useState<Challenge | null | undefined>(undefined)
  const [board, setBoard] = useState<Entry[]>([])
  const [goal, setGoal] = useState('12')
  const [saving, setSaving] = useState(false)
  const year = new Date().getFullYear()
  const value = Math.floor(Number(goal))
  const valid = value >= 1 && value <= 1000

  const load = () => {
    api.get('/challenges/me').then(r => { setChallenge(r.data); if (r.data) setGoal(String(r.data.goal)) }).catch(() => setChallenge(c => c ?? null))
    api.get('/challenges/leaderboard').then(r => setBoard(r.data)).catch(() => {})
  }
  useEffect(load, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    setSaving(true)
    try {
      await api.post('/challenges/', { goal: value, year })
      toast.success(`Goal set to ${value} ${value === 1 ? 'book' : 'books'}`)
      load()
    } catch (err) { toast.error(errorText(err, 'Your goal was not saved. Try again.')) }
    finally { setSaving(false) }
  }

  const left = challenge ? Math.max(0, challenge.goal - challenge.books_read) : 0

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <h1>{challenge?.completed ? `You reached your ${year} goal` : `Your ${year} reading goal`}</h1>
          {challenge && <p>{challenge.books_read} of {challenge.goal} books read{left > 0 && `, ${left} to go`}</p>}
          {challenge === null && <p>Choose how many books you want to finish this year.</p>}
        </div>
      </div>

      {challenge === undefined && <div className="skel" style={{ height: 120 }} />}
      {challenge && (challenge.goal <= 60
        ? <Spines goal={challenge.goal} read={challenge.books_read} />
        : <Bar percent={challenge.progress} label="Goal progress" />)}

      <form className="panel" onSubmit={save} style={{ marginTop: 28 }}>
        <h3 style={{ marginBottom: 14 }}>{challenge ? 'Change your goal' : 'Set your goal'}</h3>
        <div className="chips" style={{ marginBottom: 18 }}>{PRESETS.map(n => <button key={n} type="button" className="chip" aria-pressed={value === n} onClick={() => setGoal(String(n))}>{n}</button>)}</div>
        <div className="progress">
          <input className="input" type="number" inputMode="numeric" min={1} max={1000} value={goal} onChange={e => setGoal(e.target.value)} aria-label="Books this year" />
          <span className="small muted">books this year</span>
          <button className="btn btn-primary" disabled={saving || !valid || value === challenge?.goal}>{saving ? 'Saving…' : 'Save goal'}</button>
        </div>
      </form>

      <section className="section">
        <h2>Leaderboard</h2>
        {board.length === 0 ? <Empty title="No one has set a goal yet">Save yours to be the first on the board.</Empty> : (
          <ol className="rows">{board.map(e => (
            <li key={e.user.id} className="row">
              <span style={{ width: 28, fontFamily: 'var(--display)', fontWeight: 600, color: e.rank === 1 ? 'var(--gold)' : 'var(--muted)' }}>{e.rank}</span>
              <Avatar name={e.user.username} />
              <div className="grow">
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 7 }}><Link href={readerPath(e.user.username)}><b>{e.user.full_name || e.user.username}</b></Link><span className="small muted">{e.books_read} of {e.goal}</span></div>
                <Bar percent={e.progress} label={`${e.user.username}'s progress`} />
              </div>
            </li>
          ))}</ol>
        )}
      </section>
    </div>
  )
}
