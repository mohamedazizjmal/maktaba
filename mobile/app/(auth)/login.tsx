import { useState } from 'react'
import { useRouter } from 'expo-router'
import AuthFrame from '../../components/AuthFrame'
import { Button, Field, Problem, SlowNote, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { errorText } from '../../lib/books'
import { useAuthStore } from '../../store/authStore'

export default function Login() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (busy) return
    if (!email.trim() || !password) return setError('Enter your email and password.')
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password })
      await setAuth(data.user, data.access_token)
    } catch (e) {
      setError(errorText(e, 'Could not reach Maktaba. Check your connection and try again.'))
      setBusy(false)
    }
  }

  return (
    <AuthFrame title="Welcome back" intro="Sign in to pick up where you left off.">
      <Problem>{error}</Problem>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
      <Button primary busy={busy} onPress={submit} style={{ marginVertical: 8 }}>Sign in</Button>
      <SlowNote busy={busy} />
      <TextLink onPress={() => router.push('/forgot')} style={{ marginTop: 12 }}>Forgot your password?</TextLink>
      <TextLink onPress={() => router.push('/register')}>New here? Create an account</TextLink>
    </AuthFrame>
  )
}
