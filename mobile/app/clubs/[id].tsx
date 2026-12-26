import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, ScrollView, View } from 'react-native'
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Composer from '../../components/Composer'
import { readerPath } from '../../components/People'
import { Avatar, Empty, Failed, Loading, Screen, T } from '../../components/ui'
import api from '../../lib/api'
import { Club, errorText, Reader, statusOf, timeAgo } from '../../lib/books'
import { toast } from '../../lib/toast'

interface Message { id: string; content: string; created_at: string; user?: Reader | null }

export default function ClubChat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [name, setName] = useState('')
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [problem, setProblem] = useState<'closed' | 'offline' | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const log = useRef<ScrollView>(null)
  // Follow the conversation, unless the reader has scrolled up to earlier messages
  const atEnd = useRef(true)

  useEffect(() => { api.get<Club>(`/clubs/${id}`).then(r => setName(r.data.name)).catch(() => {}) }, [id])
  const check = useCallback(() => {
    if (AppState.currentState !== 'active') return
    api.get<Message[]>(`/clubs/${id}/messages`)
      .then(r => { setProblem(null); setMessages(old => (old && old.length === r.data.length && old.at(-1)?.id === r.data.at(-1)?.id ? old : r.data)) })
      .catch(e => setProblem([403, 404].includes(statusOf(e) ?? 0) ? 'closed' : 'offline'))
  }, [id])
  useFocusEffect(useCallback(() => {
    check()
    const timer = setInterval(check, 5000)
    return () => clearInterval(timer)
  }, [check]))

  const send = async () => {
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    try {
      const { data } = await api.post(`/clubs/${id}/messages`, { content })
      atEnd.current = true
      setMessages(m => (m?.some(x => x.id === data.id) ? m : [...(m ?? []), data]))
      setText('')
    } catch (e) { toast(errorText(e, 'Your message was not sent. Try again.'), 'bad') } finally { setSending(false) }
  }

  return (
    <Screen fixed>
      <Stack.Screen options={{ title: name || 'Club chat' }} />
      {problem === 'closed' ? <Empty title="You can't open this chat">You need to join the club first, or it may have been deleted.</Empty>
        : messages === null ? (problem ? <Failed onRetry={check} /> : <Loading />) : (
          <>
            <ScrollView ref={log} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 18, flexGrow: 1, justifyContent: 'flex-end' }} scrollEventThrottle={100}
              onScroll={({ nativeEvent: n }) => { atEnd.current = n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height < 80 }}
              onLayout={() => { if (atEnd.current) log.current?.scrollToEnd({ animated: false }) }}
              onContentSizeChange={() => { if (atEnd.current) log.current?.scrollToEnd({ animated: false }) }}>
              {messages.length === 0 && <View style={{ marginVertical: 'auto' }}><Empty title="No messages yet">Say hello, or ask what everyone is reading.</Empty></View>}
              {messages.map(m => (
                <View key={m.id} style={{ flexDirection: 'row', gap: 12 }}>
                  <Avatar name={m.user?.username} size={36} />
                  <View style={{ flex: 1 }}>
                    <T kind="small"><T kind="bold" style={{ fontSize: 14.5 }} onPress={() => m.user && router.push(readerPath(m.user.username))}>{m.user ? `@${m.user.username}` : 'Former member'}</T>  {timeAgo(m.created_at)}</T>
                    <T selectable>{m.content}</T>
                  </View>
                </View>
              ))}
            </ScrollView>
            <Composer value={text} onChange={setText} onSend={send} busy={sending} placeholder="Write a message" bottom={insets.bottom} />
          </>
        )}
    </Screen>
  )
}
