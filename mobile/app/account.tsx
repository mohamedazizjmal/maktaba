import { useState } from 'react'
import { View } from 'react-native'
import { Button, Field, Panel, S, Screen, Section, T } from '../components/ui'
import api from '../lib/api'
import { errorText } from '../lib/books'
import { toast } from '../lib/toast'
import { C } from '../lib/theme'
import { useAuthStore } from '../store/authStore'

function useJob(job: () => Promise<void>, fallback: string) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try { await job() } catch (e) { toast(errorText(e, fallback), 'bad') } finally { setBusy(false) }
  }
  return { busy, run }
}

function EditProfile() {
  const { user, setUser } = useAuthStore()
  const [name, setName] = useState(user?.full_name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const { busy, run } = useJob(async () => {
    await setUser((await api.patch('/auth/me', { full_name: name.trim(), bio: bio.trim() })).data)
    toast('Profile saved')
  }, 'Your profile was not saved. Try again.')
  return (
    <>
      <Field label="Full name" value={name} onChangeText={setName} maxLength={80} autoComplete="name" />
      <Field label="About you" value={bio} onChangeText={setBio} maxLength={500} multiline placeholder="What do you like to read?" />
      <Button primary busy={busy} onPress={run}>Save profile</Button>
    </>
  )
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const { user, setAuth } = useAuthStore()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const { busy, run } = useJob(async () => {
    const { data } = await api.post('/auth/password', { current_password: current, new_password: next })
    if (user) await setAuth(user, data.access_token)
    toast('Password changed. Other devices are signed out.')
    onDone()
  }, 'Your password was not changed. Try again.')
  return (
    <Panel>
      <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
      <Field label="New password, at least 8 characters" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
      <View style={[S.row, { gap: 10 }]}><Button primary busy={busy} disabled={!current || next.length < 8} onPress={run}>Change password</Button><Button onPress={onDone}>Cancel</Button></View>
    </Panel>
  )
}

function DeleteAccount({ onDone }: { onDone: () => void }) {
  const logout = useAuthStore(s => s.logout)
  const [password, setPassword] = useState('')
  const { busy, run } = useJob(async () => {
    await api.post('/auth/delete', { password })
    await logout()
    toast('Your account is deleted')
  }, 'Your account was not deleted. Try again.')
  return (
    <Panel>
      <T kind="h3">Delete your account?</T>
      <T style={{ color: C.muted, marginTop: 6, marginBottom: 16 }}>This removes your library, reviews, goals and messages for good. Clubs you run pass to another member, or close if you’re the only one.</T>
      <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
      <View style={{ gap: 10 }}><Button danger busy={busy} disabled={!password} onPress={run}>Delete my account</Button><Button onPress={onDone}>Keep my account</Button></View>
    </Panel>
  )
}

export default function Account() {
  const [open, setOpen] = useState<'password' | 'delete' | null>(null)
  const close = () => setOpen(null)
  return (
    <Screen>
      <EditProfile />
      <Section title="Sign-in and security">
        {open === 'password' ? <ChangePassword onDone={close} /> : open === 'delete' ? <DeleteAccount onDone={close} /> : (
          <View style={{ gap: 10 }}><Button onPress={() => setOpen('password')}>Change password</Button><Button danger onPress={() => setOpen('delete')}>Delete account</Button></View>
        )}
      </Section>
    </Screen>
  )
}
