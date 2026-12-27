import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { BookReview } from '../../components/Reading'
import { Shelf, ShelfBook } from '../../components/Shelf'
import { Avatar, Button, Empty, Failed, Loading, S, Screen, Section, T } from '../../components/ui'
import api from '../../lib/api'
import { count, errorText, Reader, Review, statusOf, useLoad } from '../../lib/books'
import { toast } from '../../lib/toast'
import { C } from '../../lib/theme'

interface ShelvedBook { id: string; title: string; authors: string[]; cover_url: string | null }
interface Page extends Reader { bio: string | null; joined: string; is_me: boolean; followers_count: number; following_count: number; counts: { want_to_read: number; reading: number; read: number }; reading: ShelvedBook[]; read: ShelvedBook[]; reviews: Review[] }

export default function ReaderPage() {
  const router = useRouter()
  const { username } = useLocalSearchParams<{ username: string }>()
  const [page, setPage] = useState<Page | null | 'missing'>(null)
  const load = useCallback(async () => {
    try { setPage((await api.get(`/social/users/${encodeURIComponent(username)}`)).data) } catch (e) { if (statusOf(e) !== 404) throw e; setPage('missing') }
  }, [username])
  const { failed, refreshing, refresh } = useLoad(load)

  if (page === 'missing') return <Screen center><Empty title="No reader with that name" action={<Button primary onPress={() => router.navigate('/social')}>Find readers</Button>}>They may have closed their account, or the link is wrong.</Empty></Screen>
  if (!page) return <Screen>{failed ? <Failed onRetry={refresh} /> : <Loading />}</Screen>

  const follow = async () => {
    try {
      const { data } = await api.post(`/social/follow/${page.id}`)
      setPage({ ...page, is_following: data.following, followers_count: page.followers_count + (data.following ? 1 : -1) })
    } catch (e) { toast(errorText(e), 'bad') }
  }
  const name = page.full_name || page.username
  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={[S.row, { gap: 16 }]}>
        <Avatar name={name} size={76} />
        <View style={{ flex: 1 }}><T kind="h1" style={{ fontSize: 23, lineHeight: 31 }}>{name}</T><T kind="small">@{page.username}, here since {new Date(page.joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</T></View>
      </View>
      {!!page.bio && <T kind="soft" style={{ marginTop: 14 }}>{page.bio}</T>}
      <T style={{ color: C.muted, marginVertical: 16 }}>{page.counts.read} read, {page.counts.reading} reading, {count(page.followers_count, 'follower')}, {page.following_count} following</T>
      {page.is_me ? <Button onPress={() => router.push('/account')}>Edit profile</Button> : <Button primary={!page.is_following} onPress={follow}>{page.is_following ? 'Unfollow' : 'Follow'}</Button>}
      {([['Reading now', page.reading], ['Finished', page.read]] as const).map(([title, books]) => books.length > 0 && (
        <Section key={title} title={title}><Shelf>{books.map(b => <ShelfBook key={b.id} id={b.id} title={b.title} authors={b.authors} cover={b.cover_url} />)}</Shelf></Section>
      ))}
      <Section title="Reviews">{page.reviews.length === 0 ? <T style={{ color: C.muted }}>No reviews yet.</T> : page.reviews.map(r => <BookReview key={r.id} review={r} />)}</Section>
    </Screen>
  )
}
