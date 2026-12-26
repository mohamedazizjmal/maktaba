'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '@/lib/api'
import { errorText } from '@/lib/books'
import { useAuthStore } from '@/store/authStore'

function useForm(job: () => Promise<void>, fallback: string) {
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try { await job() } catch (err) { toast.error(errorText(err, fallback)) } finally { setBusy(false) }
  }
  return { busy, submit }
}

export function EditProfile({ onDone }: { onDone: () => void }) {
  const { user, setUser } = useAuthStore()
  const [name, setName] = useState(user?.full_name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const { busy, submit } = useForm(async () => {
    setUser((await api.patch('/auth/me', { full_name: name, bio })).data)
    toast.success('Profile saved')
    onDone()
  }, 'Your profile was not saved. Try again.')

  return (
    <form className="panel" onSubmit={submit} style={{ marginBottom: 40 }}>
      <label className="field"><span>Full name</span><input className="input" maxLength={80} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="field"><span>About you</span><textarea className="input" rows={3} maxLength={500} placeholder="What do you like to read?" value={bio} onChange={e => setBio(e.target.value)} /></label>
      <div className="actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button><button type="button" className="btn" onClick={onDone}>Cancel</button></div>
    </form>
  )
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const { user, setAuth } = useAuthStore()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const { busy, submit } = useForm(async () => {
    const { data } = await api.post('/auth/password', { current_password: current, new_password: next })
    if (user) setAuth(user, data.access_token)
    toast.success('Password changed. Other devices are signed out.')
    onDone()
  }, 'Your password was not changed. Try again.')

  return (
    <form className="panel" onSubmit={submit}>
      <label className="field"><span>Current password</span><input className="input" type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></label>
      <label className="field"><span>New password (at least 8 characters)</span><input className="input" type="password" autoComplete="new-password" minLength={8} required value={next} onChange={e => setNext(e.target.value)} /></label>
      <div className="actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button><button type="button" className="btn" onClick={onDone}>Cancel</button></div>
    </form>
  )
}

function DeleteAccount({ onDone }: { onDone: () => void }) {
  const router = useRouter()
  const logout = useAuthStore(s => s.logout)
  const [password, setPassword] = useState('')
  const { busy, submit } = useForm(async () => {
    await api.post('/auth/delete', { password })
    logout()
    toast.success('Your account is deleted')
    router.push('/')
  }, 'Your account was not deleted. Try again.')

  return (
    <form className="panel" onSubmit={submit}>
      <h3>Delete your account?</h3>
      <p className="muted" style={{ margin: '8px 0 18px' }}>This removes your library, reviews, goals and messages for good. Clubs you run pass to another member, or close if you&rsquo;re the only one.</p>
      <label className="field"><span>Your password</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <div className="actions"><button className="btn btn-danger" disabled={busy}>{busy ? 'Deleting…' : 'Delete my account'}</button><button type="button" className="btn" onClick={onDone}>Keep my account</button></div>
    </form>
  )
}

export function AccountSettings() {
  const [open, setOpen] = useState<'password' | 'delete' | null>(null)
  const close = () => setOpen(null)
  return (
    <section className="section">
      <h2 style={{ marginBottom: 16 }}>Account</h2>
      {open === 'password' ? <ChangePassword onDone={close} /> : open === 'delete' ? <DeleteAccount onDone={close} /> : (
        <div className="actions">
          <button type="button" className="btn" onClick={() => setOpen('password')}>Change password</button>
          <button type="button" className="btn btn-danger" onClick={() => setOpen('delete')}>Delete account</button>
        </div>
      )}
    </section>
  )
}
