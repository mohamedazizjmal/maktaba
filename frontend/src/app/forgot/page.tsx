'use client'
import { useState } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { errorText } from '@/lib/books'
import AuthFrame from '@/components/AuthFrame'
import { SlowNote } from '@/components/WakeServer'

export default function ForgotPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/auth/forgot', { email })
      setSent(true)
    } catch (err) {
      setError(errorText(err, 'Could not reach Maktaba. Check your connection and try again.'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) return (
    <AuthFrame title="Check your email" intro={`If ${email} has an account, a link to choose a new password is on its way. It works for 30 minutes.`}>
      <p className="muted">Nothing after a few minutes? Look in your spam folder, or <button type="button" className="text-link" style={{ border: 0, background: 'none', padding: 0 }} onClick={() => setSent(false)}>try again</button>.</p>
      <p style={{ marginTop: 24 }}><Link href="/login" className="text-link">Back to sign in</Link></p>
    </AuthFrame>
  )
  return (
    <AuthFrame title="Forgot your password?" intro="Enter your email and we'll send you a link to choose a new one.">
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <label className="field"><span>Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 6 }} disabled={loading}>{loading ? 'Sending…' : 'Send the link'}</button>
        <SlowNote busy={loading} />
      </form>
      <p style={{ marginTop: 24 }}><Link href="/login" className="text-link">Back to sign in</Link></p>
    </AuthFrame>
  )
}
