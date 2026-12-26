'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'
import AuthFrame from '@/components/AuthFrame'
import { SlowNote } from '@/components/WakeServer'

export default function ResetPage() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      // The emailed link carries its token after the #
      const res = await api.post('/auth/reset', { token: window.location.hash.slice(1), new_password: password })
      setAuth(res.data.user, res.data.access_token)
      toast.success('Password changed')
      router.replace('/home')
    } catch (err) {
      setError(errorText(err, 'Could not reach Maktaba. Check your connection and try again.'))
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Choose a new password" intro="You'll be signed in here, and signed out everywhere else.">
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <label className="field"><span>New password, at least 8 characters</span>
          <input className="input" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 6 }} disabled={loading}>{loading ? 'Saving…' : 'Save password'}</button>
        <SlowNote busy={loading} />
      </form>
      <p style={{ marginTop: 24 }}><Link href="/forgot" className="text-link">Ask for a new link</Link></p>
    </AuthFrame>
  )
}
