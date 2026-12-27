import { useState } from 'react'
import { useRouter } from 'expo-router'
import AuthFrame from '../../components/AuthFrame'
import { Button, Field, Problem, SlowNote, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { errorText } from '../../lib/books'
import { useAuthStore } from '../../store/authStore'

export default function Register() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [form, setForm] = useState({ full_name: '', username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (key: keyof typeof form) => ({ value: form[key], onChangeText: (v: string) => setForm(f => ({ ...f, [key]: v })) })

  const submit = async () => {
    if (busy) return
    if (!form.username.trim() || !form.email.trim()) return setError('Enter a username and your email.')
    if (form.password.length < 8) return setError('Your password needs at least 8 characters.')
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/register', { ...form, full_name: form.full_name.trim(), username: form.username.trim(), email: form.email.trim() })
      await setAuth(data.user, data.access_token)
    } catch (e) {
      setError(errorText(e, 'Could not reach Maktaba. Check your connection and try again.'))
      setBusy(false)
    }
  }

  return (
    <AuthFrame title="Start your shelf" intro="Create a free account to keep track of what you read.">
      <Problem>{error}</Problem>
      <Field label="Full name (optional)" {...bind('full_name')} autoComplete="name" maxLength={80} />
      <Field label="Username" {...bind('username')} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" />
      <Field label="Email" {...bind('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Field label="Password, at least 8 characters" {...bind('password')} secureTextEntry autoCapitalize="none" autoComplete="new-password" onSubmitEditing={submit} />
      <Button primary busy={busy} onPress={submit} style={{ marginVertical: 8 }}>Create account</Button>
      <SlowNote busy={busy} />
      <TextLink onPress={() => router.dismissTo('/login')} style={{ marginTop: 12 }}>Already have an account? Sign in</TextLink>
    </AuthFrame>
  )
}
