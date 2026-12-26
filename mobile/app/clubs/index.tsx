import { useCallback, useEffect, useState } from 'react'
import { Pressable, Share, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Check, Cover, Empty, Failed, Field, Loading, Panel, S, Screen, Sheet, T, Tabs } from '../../components/ui'
import api, { SITE } from '../../lib/api'
import { Club, confirm, count, errorText, ShelfEntry, useLoad } from '../../lib/books'
import { toast } from '../../lib/toast'
import { C, F } from '../../lib/theme'

/** Create a club, or for its owner change it: details, current book, or close it. */
function ClubForm({ club, onDone, onCancel }: { club?: Club; onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState(club?.name ?? '')
  const [description, setDescription] = useState(club?.description ?? '')
  const [isPublic, setPublic] = useState(club?.is_public ?? true)
  const [book, setBook] = useState<{ id: string; title: string | null } | null>(club?.current_book ?? null)
  const [books, setBooks] = useState<ShelfEntry[]>([])
  const [picking, setPicking] = useState(false)
  const [saving, setSaving] = useState(false)
  const existing = !!club
  useEffect(() => { if (existing) api.get('/shelves/').then(r => setBooks(r.data)).catch(() => {}) }, [existing])

  const save = async () => {
    setSaving(true)
    const form = { name: name.trim(), description: description.trim(), is_public: isPublic }
    try {
      if (club) await api.patch(`/clubs/${club.id}`, { ...form, current_book_id: book?.id ?? null })
      else await api.post('/clubs/', form)
      toast(club ? 'Club saved' : 'Club created')
      onDone()
    } catch (e) { toast(errorText(e, 'The club was not saved. Try again.'), 'bad'); setSaving(false) }
  }
  const remove = () => confirm(`Delete ${club!.name}?`, 'All its messages go too. This cannot be undone.', 'Delete', async () => {
    try { await api.delete(`/clubs/${club!.id}`); toast('Club deleted'); onDone() } catch (e) { toast(errorText(e, 'The club was not deleted. Try again.'), 'bad') }
  })
  const options = books.map(b => ({ id: b.book_id, title: b.book_title }))
  if (club?.current_book && !options.some(o => o.id === club.current_book!.id)) options.unshift(club.current_book)

  return (
    <Panel style={{ marginVertical: 14 }}>
      <Field label="Club name" value={name} onChangeText={setName} maxLength={80} />
      <Field label="What is it about?" value={description} onChangeText={setDescription} maxLength={1000} multiline />
      {club && (
        <View style={{ marginBottom: 14 }}>
          <T style={{ fontFamily: F.medium, fontSize: 15, marginBottom: 6 }}>Now reading</T>
          <Button icon="book-outline" onPress={() => setPicking(true)}>{book?.title || 'Choose a book'}</Button>
        </View>
      )}
      <Check value={isPublic} onChange={setPublic}>Public, so anyone can find and join it</Check>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button primary busy={saving} disabled={!name.trim()} onPress={save}>{club ? 'Save club' : 'Create club'}</Button>
        <Button onPress={onCancel}>Cancel</Button>
        {club && <Button danger onPress={remove}>Delete club</Button>}
      </View>
      <Sheet title={options.length ? 'Choose from your library' : 'Add books to your library to choose one here'} open={picking} onClose={() => setPicking(false)} items={[
        { label: 'No book chosen', on: !book, onPress: () => setBook(null) },
        ...options.map(o => ({ label: o.title || 'Untitled', on: o.id === book?.id, onPress: () => setBook(o) })),
      ]} />
    </Panel>
  )
}

export default function Clubs() {
  const router = useRouter()
  const { club: invited } = useLocalSearchParams<{ club?: string }>()
  const [invite, setInvite] = useState<Club | null>(null)
  const [link, setLink] = useState('')
  const [tab, setTab] = useState<'discover' | 'mine' | 'invite'>('discover')
  const [clubs, setClubs] = useState<Club[] | null>(null)
  const [mine, setMine] = useState<Club[]>([])
  const [managing, setManaging] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    const [all, own] = await Promise.all([api.get('/clubs/'), api.get('/clubs/me')])
    setClubs(all.data)
    setMine(own.data)
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)

  const openInvite = useCallback((id: string) => api.get<Club>(`/clubs/${id}`).then(r => { setInvite(r.data); setLink('') }).catch(e => toast(errorText(e, 'That club no longer exists.'), 'bad')), [])
  useEffect(() => { if (invited) openInvite(invited) }, [invited, openInvite])
  const readLink = () => {
    const id = link.match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0]
    if (id) openInvite(id)
    else toast('That is not a Maktaba invite link.', 'bad')
  }

  const change = async (c: Club) => {
    try {
      await api.post(`/clubs/${c.id}/join`)
      toast(c.is_member ? `Left ${c.name}` : `Joined ${c.name}`)
      setInvite(null)
      if (!c.is_member) setTab('mine')
      load().catch(() => {})
    } catch (e) { toast(errorText(e), 'bad') }
  }
  const join = (c: Club) => c.is_member ? confirm(`Leave ${c.name}?`, c.is_public ? 'You can join again later.' : 'You need a new invite to come back.', 'Leave', () => change(c)) : change(c)
  const share = (c: Club) => { Share.share({ message: `Join ${c.name} on Maktaba: ${SITE}/clubs?club=${c.id}` }).catch(() => toast('Sharing is not available here.', 'bad')) }

  const list = tab === 'mine' ? mine : clubs
  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {creating
        ? <ClubForm onDone={() => { setCreating(false); setTab('mine'); refresh() }} onCancel={() => setCreating(false)} />
        : <Button primary icon="add" onPress={() => setCreating(true)} style={{ marginBottom: 14 }}>Create a club</Button>}
      {invite && (
        <Panel style={{ marginBottom: 14, gap: 12 }}>
          <View><T kind="h3">{invite.is_member ? `You're already in ${invite.name}` : `You're invited to ${invite.name}`}</T><T kind="small">{count(invite.members_count, 'member')}{invite.owner && `, run by @${invite.owner.username}`}</T></View>
          <View style={S.row}>{!invite.is_member && <Button primary onPress={() => join(invite)}>Join</Button>}<Button onPress={() => setInvite(null)}>{invite.is_member ? 'Close' : 'Not now'}</Button></View>
        </Panel>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'discover', label: 'Discover' }, { key: 'mine', label: `My clubs ${mine.length}` }, { key: 'invite', label: 'Use an invite' }]} />

      {tab === 'invite' ? (
        <><Field label="Invite link" placeholder="Paste the link you were sent" value={link} onChangeText={setLink} onSubmitEditing={readLink} autoCapitalize="none" autoCorrect={false} /><Button primary disabled={!link.trim()} onPress={readLink}>Open invite</Button></>
      ) : list === null ? (failed ? <Failed onRetry={refresh} /> : <Loading />) : list.length === 0 ? (
        tab === 'mine' ? <Empty title="You haven't joined a club" action={<Button onPress={() => setTab('discover')}>Discover clubs</Button>}>Join one to read together and use its group chat.</Empty>
          : <Empty title="No clubs yet">Create the first one and invite your friends to join.</Empty>
      ) : list.map(c => managing === c.id ? <ClubForm key={c.id} club={c} onDone={() => { setManaging(null); refresh() }} onCancel={() => setManaging(null)} /> : (
        <View key={c.id} style={[S.item, { gap: 12 }]}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            {c.current_book && <Pressable role="link" aria-label={c.current_book.title} onPress={() => router.push(`/book/${c.current_book!.id}`)}><Cover src={c.current_book.cover_url} title={c.current_book.title} width={62} /></Pressable>}
            <View style={{ flex: 1, gap: 3 }}>
              <T kind="h3">{c.name}</T>
              <T kind="small">{count(c.members_count, 'member')}{c.owner && `, run by ${c.is_owner ? 'you' : `@${c.owner.username}`}`}{!c.is_public && ', private'}</T>
              {!!c.description && <T kind="soft">{c.description}</T>}
              {c.current_book && <T kind="small">Now reading <T kind="small" style={{ fontFamily: F.bold, color: C.text }}>{c.current_book.title}</T></T>}
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {c.is_member && <Button small primary onPress={() => router.push(`/clubs/${c.id}`)}>Open chat</Button>}
            {c.is_member && <Button small onPress={() => share(c)}>Invite</Button>}
            {c.is_owner ? <Button small onPress={() => setManaging(c.id)}>Manage</Button> : <Button small primary={!c.is_member} onPress={() => join(c)}>{c.is_member ? 'Leave' : 'Join'}</Button>}
          </View>
        </View>
      ))}
    </Screen>
  )
}
