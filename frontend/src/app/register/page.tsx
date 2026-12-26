'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import { errorText } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import AuthFrame from '@/components/AuthFrame'

const FIELDS = [
  { key: 'full_name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { key: 'username', label: 'Username', type: 'text', autoComplete: 'username' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
] as const

export default function RegisterPage() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [form, setForm] = useState({ email: '', username: '', password: '', full_name: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/auth/register', form)
      setAuth(res.data.user, res.data.access_token)
      router.push('/home')
    } catch (err) {
      setError(errorText(err, 'Could not reach Maktaba. Check your connection and try again.'))
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Start your shelf" intro="Create a free account to keep track of what you read.">
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        {FIELDS.map(f => (
          <label className="field" key={f.key}><span>{f.label}</span>
            <input className="input" type={f.type} autoComplete={f.autoComplete} required={f.key !== 'full_name'} value={form[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
          </label>
        ))}
        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 6 }} disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted" style={{ marginTop: 24 }}>Already have an account? <Link href="/login" className="text-link">Sign in</Link></p>
    </AuthFrame>
  )
}
