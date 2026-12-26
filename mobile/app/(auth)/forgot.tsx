import { useState } from 'react'
import { useRouter } from 'expo-router'
import AuthFrame from '../../components/AuthFrame'
import { Button, Field, Problem, SlowNote, T, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { errorText } from '../../lib/books'
import { C } from '../../lib/theme'

export default function Forgot() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const back = <TextLink onPress={() => router.dismissTo('/login')} style={{ marginTop: 12 }}>Back to sign in</TextLink>

  const submit = async () => {
    if (busy) return
    if (!email.trim()) return setError('Enter your email.')
    setBusy(true)
    setError('')
    try { await api.post('/auth/forgot', { email: email.trim() }); setSent(true) }
    catch (e) { setError(errorText(e, 'Could not reach Maktaba. Check your connection and try again.')) }
    finally { setBusy(false) }
  }

  if (sent) return (
    <AuthFrame title="Check your email" intro={`If ${email.trim()} has an account, a link to choose a new password is on its way. It works for 30 minutes.`}>
      <T style={{ color: C.muted }}>The link opens the Maktaba website. Choose your new password there, then sign in here. If nothing arrives, look in your spam folder.</T>
      <TextLink onPress={() => setSent(false)} style={{ marginTop: 12 }}>Send it again</TextLink>
      {back}
    </AuthFrame>
  )
  return (
    <AuthFrame title="Forgot your password?" intro="Enter your email and we'll send you a link to choose a new one.">
      <Problem>{error}</Problem>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" onSubmitEditing={submit} />
      <Button primary busy={busy} onPress={submit} style={{ marginVertical: 8 }}>Send the link</Button>
      <SlowNote busy={busy} />
      {back}
    </AuthFrame>
  )
}
