import { useCallback, useState } from 'react'
import { Pressable } from 'react-native'
import { Href, useRouter } from 'expo-router'
import { Empty, Failed, Loading, S, Screen, T } from '../components/ui'
import api from '../lib/api'
import { timeAgo, useLoad } from '../lib/books'
import { useUnread } from '../lib/notices'
import { F } from '../lib/theme'

interface Notice { id: string; message: string; is_read: boolean; link: string | null; created_at: string }

export default function Notifications() {
  const router = useRouter()
  const [items, setItems] = useState<Notice[] | null>(null)
  const load = useCallback(async () => {
    const { data } = await api.get<Notice[]>('/notifications/')
    setItems(data)
    if (data.some(n => !n.is_read)) await api.patch('/notifications/read-all')
    useUnread.setState({ unread: 0 })
  }, [])
  const { failed, refreshing, refresh } = useLoad(load)
  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {items === null ? (failed ? <Failed onRetry={refresh} /> : <Loading />) : items.length === 0
        ? <Empty title="Nothing yet">You will hear about new followers and club members here.</Empty>
        : items.map(n => (
          <Pressable key={n.id} role={n.link ? 'link' : undefined} disabled={!n.link} onPress={() => router.push(n.link as Href)} style={S.item}>
            <T style={!n.is_read && { fontFamily: F.bold }}>{n.message}</T><T kind="small">{timeAgo(n.created_at)}</T>
          </Pressable>
        ))}
    </Screen>
  )
}
