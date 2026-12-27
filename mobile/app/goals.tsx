import { useCallback, useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { readerPath } from '../components/People'
import { Avatar, Bar, Button, Chips, Empty, Failed, Loading, Panel, S, Screen, Section, T } from '../components/ui'
import api from '../lib/api'
import { count, errorText, Reader, useLoad } from '../lib/books'
import { toast } from '../lib/toast'
import { C, CLOTHS, F } from '../lib/theme'

interface Challenge { goal: number; books_read: number; progress: number; completed: boolean }
interface Entry extends Challenge { rank: number; user: Reader }
const PRESETS = [5, 10, 12, 20, 24, 30, 50, 100]

/** A goal as a shelf: one spine per book, filled once it is read. */
function Spines({ goal, read }: { goal: number; read: number }) {
  const width = goal <= 12 ? 36 : goal <= 30 ? 24 : 14
  return (
    <View role="img" aria-label={`${read} of ${goal} books read`} style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
      {Array.from({ length: goal }, (_, i) => (
        <View key={i} style={{ height: 106, justifyContent: 'flex-end', borderBottomWidth: 7, borderColor: '#3A3568', paddingRight: 3 }}>
          <View style={{ width, height: 66 + ((i * 17) % 34), borderRadius: 3, overflow: 'hidden', backgroundColor: i < read ? CLOTHS[(i * 3) % CLOTHS.length] : 'rgba(255,255,255,0.05)', borderWidth: i < read ? 0 : 1, borderColor: C.lineStrong, borderStyle: 'dashed' }}>
            {i < read && <LinearGradient colors={['rgba(255,255,255,0.25)', 'transparent', 'rgba(0,0,0,0.25)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />}
          </View>
        </View>
      ))}
    </View>
  )
}

export default function Goals() {
  const router = useRouter()
  const [challenge, setChallenge] = useState<Challenge | null | undefined>(undefined)
  const [board, setBoard] = useState<Entry[]>([])
  const [goal, setGoal] = useState('12')
  const [saving, setSaving] = useState(false)
  const year = new Date().getFullYear()
  const value = /^\d+$/.test(goal) ? Number(goal) : 0
  const valid = value >= 1 && value <= 1000

  const load = useCallback(async () => {
    const [mine, all] = await Promise.all([api.get('/challenges/me'), api.get('/challenges/leaderboard')])
    setChallenge(mine.data)
    if (mine.data) setGoal(String(mine.data.goal))
    setBoard(all.data)
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)
  if (challenge === undefined) return <Screen>{failed ? <Failed onRetry={refresh} /> : <Loading />}</Screen>

  const save = async () => {
    setSaving(true)
    try { await api.post('/challenges/', { goal: value, year }); toast(`Goal set to ${count(value, 'book')}`); await load() }
    catch (e) { toast(errorText(e, 'Your goal was not saved. Try again.'), 'bad') } finally { setSaving(false) }
  }
  const left = challenge ? Math.max(0, challenge.goal - challenge.books_read) : 0

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <T kind="h1">{challenge?.completed ? `You reached your ${year} goal` : `Your ${year} reading goal`}</T>
      <T style={{ color: C.muted, marginTop: 4, marginBottom: 20 }}>{challenge ? `${challenge.books_read} of ${challenge.goal} books read${left > 0 ? `, ${left} to go` : ''}` : 'Choose how many books you want to finish this year.'}</T>
      {challenge && (challenge.goal <= 60 ? <Spines goal={challenge.goal} read={challenge.books_read} /> : <Bar percent={challenge.progress} label="Goal progress" />)}
      <Panel style={{ marginTop: 26, gap: 16 }}>
        <T kind="h3">{challenge ? 'Change your goal' : 'Set your goal'}</T>
        <Chips items={PRESETS.map(n => ({ value: n, label: String(n) }))} value={value} onPress={n => setGoal(String(n))} />
        <View style={S.row}><TextInput aria-label="Books this year" value={goal} onChangeText={setGoal} keyboardType="number-pad" maxLength={4} selectTextOnFocus style={[S.input, { width: 84, textAlign: 'center' }]} /><T kind="small">books this year</T></View>
        <Button primary busy={saving} disabled={!valid || value === challenge?.goal} onPress={save}>Save goal</Button>
      </Panel>
      <Section title="Leaderboard">
        {board.length === 0 && <Empty title="No one has set a goal yet">Save yours to be the first on the board.</Empty>}
        {board.map(e => (
          <Pressable key={e.user.id} role="link" onPress={() => router.push(readerPath(e.user.username))} style={[S.row, S.item]}>
            <T style={{ width: 26, fontFamily: F.display, color: e.rank === 1 ? C.gold : C.muted }}>{e.rank}</T>
            <Avatar name={e.user.username} />
            <View style={{ flex: 1, gap: 7 }}>
              <View style={[S.row, { justifyContent: 'space-between' }]}><T kind="bold" numberOfLines={1} style={{ flex: 1 }}>{e.user.full_name || e.user.username}</T><T kind="small">{e.books_read} of {e.goal}</T></View>
              <Bar percent={e.progress} label={`${e.user.username}'s progress`} />
            </View>
          </Pressable>
        ))}
      </Section>
    </Screen>
  )
}
