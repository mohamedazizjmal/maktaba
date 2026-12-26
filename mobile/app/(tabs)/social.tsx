import { useCallback, useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ReaderRow, readerPath } from '../../components/People'
import { Avatar, Button, Cover, Empty, Failed, Loading, S, Screen, T, Tabs } from '../../components/ui'
import api from '../../lib/api'
import { errorText, Reader, timeAgo, useLoad } from '../../lib/books'
import { toast } from '../../lib/toast'
import { C, F } from '../../lib/theme'

interface Activity { id: string; user: Reader | null; activity_type: string; book_id: string | null; book_title: string | null; book_cover: string | null; created_at: string }
const VERB: Record<string, string> = { added_to_shelf: 'wants to read', wrote_review: 'reviewed', started_reading: 'started reading', finished_reading: 'finished' }

export default function Social() {
  const router = useRouter()
  const [tab, setTab] = useState<'feed' | 'discover' | 'following' | 'followers'>('feed')
  const [feed, setFeed] = useState<Activity[] | null>(null)
  const [following, setFollowing] = useState<Reader[]>([])
  const [followers, setFollowers] = useState<Reader[]>([])
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Reader[] | null>(null)

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([api.get('/social/feed'), api.get('/social/following'), api.get('/social/followers')])
    setFeed(a.data)
    setFollowing(b.data)
    setFollowers(c.data)
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)

  const find = async () => {
    if (!query.trim()) return
    try { setResults((await api.get('/social/users/search', { params: { q: query.trim() } })).data) } catch (e) { toast(errorText(e, 'Search did not work. Try again.'), 'bad') }
  }
  const toggle = async (reader: Reader) => {
    try {
      const { data } = await api.post(`/social/follow/${reader.id}`)
      setResults(r => r && r.map(x => (x.id === reader.id ? { ...x, is_following: data.following } : x)))
      toast(data.following ? `Following @${reader.username}` : `Unfollowed @${reader.username}`)
      load().catch(() => {})
    } catch (e) { toast(errorText(e), 'bad') }
  }
  const findButton = <Button primary onPress={() => setTab('discover')}>Find readers</Button>

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Button icon="chatbubbles-outline" onPress={() => router.push('/clubs')} style={{ marginBottom: 14 }}>Book clubs</Button>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'feed', label: 'Activity' }, { key: 'discover', label: 'Find readers' }, { key: 'following', label: `Following ${following.length}` }, { key: 'followers', label: `Followers ${followers.length}` }]} />

      {tab !== 'discover' && feed === null && (failed ? <Failed onRetry={refresh} /> : <Loading />)}
      {tab === 'feed' && feed?.length === 0 && <Empty title="It's quiet here" action={findButton}>Follow other readers to see what they start, finish and review.</Empty>}
      {tab === 'feed' && feed?.map(a => (
        <View key={a.id} style={[S.row, S.item]}>
          <Avatar name={a.user?.username} />
          <View style={{ flex: 1 }}>
            <T>
              <T kind="bold" role="link" onPress={() => a.user && router.push(readerPath(a.user.username))}>@{a.user?.username}</T>
              <T style={{ color: C.muted }}> {VERB[a.activity_type] ?? 'updated'} </T>
              <T style={{ fontFamily: F.bold }} role="link" onPress={() => a.book_id && router.push(`/book/${a.book_id}`)}>{a.book_title}</T>
            </T>
            <T kind="small">{timeAgo(a.created_at)}</T>
          </View>
          <Pressable role="link" aria-label={a.book_title ?? 'Book'} onPress={() => a.book_id && router.push(`/book/${a.book_id}`)}><Cover src={a.book_cover} title={a.book_title} width={46} /></Pressable>
        </View>
      ))}

      {tab === 'discover' && (
        <>
          <View style={[S.row, { gap: 10, marginBottom: 8 }]}>
            <TextInput aria-label="Search readers by name or username" placeholder="Name or username" placeholderTextColor="#8587A0" value={query} onChangeText={setQuery} onSubmitEditing={find} returnKeyType="search" autoCapitalize="none" autoCorrect={false} style={[S.input, { flex: 1 }]} />
            <Button primary onPress={find}>Search</Button>
          </View>
          {results?.length === 0 && <Empty title="No reader with that name">You can type part of a name, so try fewer letters.</Empty>}
          {results?.map(r => <ReaderRow key={r.id} reader={r} following={!!r.is_following} onToggle={() => toggle(r)} />)}
        </>
      )}
      {tab === 'following' && feed && (following.length === 0 ? <Empty title="You're not following anyone" action={findButton}>Search for a friend by username to get started.</Empty> : following.map(r => <ReaderRow key={r.id} reader={r} following onToggle={() => toggle(r)} />))}
      {tab === 'followers' && feed && (followers.length === 0 ? <Empty title="No followers yet">Post a review or join a club, and other readers will find you.</Empty> : followers.map(r => <ReaderRow key={r.id} reader={r} following={!!r.is_following} onToggle={() => toggle(r)} />))}
    </Screen>
  )
}
