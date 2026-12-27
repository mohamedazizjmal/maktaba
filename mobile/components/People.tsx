import { Pressable, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Reader } from '../lib/books'
import { Avatar, Button, S, T } from './ui'

export const readerPath = (username: string) => `/reader/${encodeURIComponent(username)}` as const

export function ReaderRow({ reader, following, onToggle }: { reader: Reader; following: boolean; onToggle: () => void }) {
  const router = useRouter()
  return (
    <View style={[S.row, S.item]}>
      <Pressable role="link" onPress={() => router.push(readerPath(reader.username))} style={[S.row, { flex: 1 }]}>
        <Avatar name={reader.username} size={46} />
        <View style={{ flex: 1 }}><T kind="bold" numberOfLines={1}>{reader.full_name || reader.username}</T><T kind="small" numberOfLines={1}>@{reader.username}</T></View>
      </Pressable>
      <Button small primary={!following} onPress={onToggle}>{following ? 'Unfollow' : 'Follow'}</Button>
    </View>
  )
}
