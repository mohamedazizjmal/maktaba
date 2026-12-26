import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Href, useRouter } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { readerPath } from '../../components/People'
import { BookReview } from '../../components/Reading'
import { Avatar, Button, Failed, Loading, S, Screen, Section, T, TextLink } from '../../components/ui'
import api from '../../lib/api'
import { count, Review, ShelfEntry, SHELVES, useLoad } from '../../lib/books'
import { C } from '../../lib/theme'
import { useAuthStore } from '../../store/authStore'

const COLOR = { want_to_read: C.pink, reading: C.purple, read: C.indigo }

export default function Profile() {
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [data, setData] = useState<{ shelves: ShelfEntry[]; reviews: Review[] } | null>(null)
  const load = useCallback(async () => {
    const [s, r] = await Promise.all([api.get('/shelves/'), api.get('/reviews/me')])
    setData({ shelves: s.data, reviews: r.data })
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)
  if (!user) return null

  const counts = SHELVES.map(s => ({ ...s, count: data?.shelves.filter(x => x.shelf_type === s.type).length ?? 0 })).reverse()
  const reviews = data?.reviews ?? []
  const average = reviews.length ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1) : null
  const links: [string, React.ComponentProps<typeof Ionicons>['name'], Href][] = [
    ['Reading goal', 'trophy-outline', '/goals'], ['Book clubs', 'chatbubbles-outline', '/clubs'],
    ['Your page as others see it', 'eye-outline', readerPath(user.username)], ['Edit profile and account', 'settings-outline', '/account'],
  ]
  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={[S.row, { gap: 16 }]}>
        <Avatar name={user.full_name || user.username} size={76} />
        <View style={{ flex: 1 }}><T kind="h1" style={{ fontSize: 23, lineHeight: 31 }}>{user.full_name || user.username}</T><T kind="small">@{user.username}</T><T kind="small" numberOfLines={1}>{user.email}</T></View>
      </View>
      {!!user.bio && <T kind="soft" style={{ marginTop: 14 }}>{user.bio}</T>}

      <View style={{ marginTop: 18 }}>{links.map(([label, icon, href]) => (
        <Pressable key={label} role="link" onPress={() => router.push(href)} style={({ pressed }) => [S.row, S.item, { opacity: pressed ? 0.6 : 1 }]}>
          <Ionicons name={icon} size={21} color={C.purpleSoft} /><T style={{ flex: 1 }}>{label}</T><Ionicons name="chevron-forward" size={18} color={C.muted} />
        </Pressable>
      ))}</View>

      {!data ? (failed ? <Failed onRetry={refresh} /> : <Loading />) : (
        <>
          <Section title={data.shelves.length ? `${count(data.shelves.length, 'book')} in your library` : 'No books yet'}>
            {data.shelves.length === 0 ? <TextLink onPress={() => router.push('/search')}>Find a book to start your library</TextLink> : (
              <>
                <View style={{ flexDirection: 'row', gap: 3, height: 16, borderRadius: 5, overflow: 'hidden', marginBottom: 12 }}>{counts.filter(c => c.count > 0).map(c => <View key={c.type} style={{ flex: c.count, backgroundColor: COLOR[c.type] }} />)}</View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 6 }}>{counts.map(c => <View key={c.type} style={[S.row, { gap: 7 }]}><View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: COLOR[c.type] }} /><T kind="small" style={{ color: C.soft }}>{c.label} {c.count}</T></View>)}</View>
              </>
            )}
          </Section>
          <Section title={`Your reviews ${reviews.length || ''}`}>
            <T style={{ color: C.muted }}>{average ? `You give ${average} stars on average` : 'Finish a book and tell others what you thought.'}</T>
            {reviews.slice(0, 3).map(r => <BookReview key={r.id} review={r} />)}
            {reviews.length > 3 && <TextLink onPress={() => router.navigate('/library')}>See all in your library</TextLink>}
          </Section>
        </>
      )}
      <Button icon="log-out-outline" onPress={logout} style={{ marginTop: 34 }}>Sign out</Button>
    </Screen>
  )
}
