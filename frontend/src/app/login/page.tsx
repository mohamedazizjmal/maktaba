'use client'
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import { errorText } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import AuthFrame from '@/components/AuthFrame'
import { SlowNote } from '@/components/WakeServer'

function Expired() {
  return useSearchParams().get('expired') ? <div className="alert" role="status">Your session ended. Sign in again to carry on.</div> : null
}

export default function LoginPage() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/auth/login', form)
      setAuth(res.data.user, res.data.access_token)
      router.push('/home')
    } catch (err) {
      setError(errorText(err, 'Could not reach Maktaba. Check your connection and try again.'))
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Welcome back" intro="Sign in to pick up where you left off.">
      {error ? <div className="alert" role="alert">{error}</div> : <Suspense><Expired /></Suspense>}
      <form onSubmit={handleSubmit}>
        <label className="field"><span>Email</span>
          <input className="input" type="email" autoComplete="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field"><span>Password</span>
          <input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 6 }} disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        <SlowNote busy={loading} />
      </form>
      <p style={{ marginTop: 24 }}><Link href="/forgot" className="text-link">Forgot your password?</Link></p>
      <p className="muted" style={{ marginTop: 10 }}>New here? <Link href="/register" className="text-link">Create an account</Link></p>
    </AuthFrame>
  )
}
