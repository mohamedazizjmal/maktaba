import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import api from '../lib/api'
import { Book, errorText } from '../lib/books'
import { C, F } from '../lib/theme'
import Composer from './Composer'
import { Check, Chips, Screen, T } from './ui'

interface Message { role: 'user' | 'assistant'; content: string; failed?: boolean }

/** The model answers in light Markdown: show its bullets, headings, bold and italics. */
const formatAnswer = (text: string) => text
  .replace(/^([ \t]*)[*-][ \t]+/gm, '$1• ')
  .replace(/^#{1,6}[ \t]+(.+)$/gm, (_, title: string) => `**${title.replace(/\*\*/g, '')}**`)
  .split(/(\*\*.+?\*\*(?!\*)|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))/g)
  .map((part, i) => {
    if (i % 2 === 0) return part
    if (!part.startsWith('**')) return <Text key={i} style={{ fontFamily: F.italic }}>{part.slice(1, -1)}</Text>
    return <Text key={i} style={{ fontFamily: F.bold, color: C.text }}>{part.slice(2, -2).replace(/\*|(?<!\w)_|_(?!\w)/g, '')}</Text>
  })

export default function AskAI({ bookId }: { bookId?: string }) {
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [spoilerSafe, setSpoilerSafe] = useState(true)
  const [book, setBook] = useState<Book | null>(null)
  const log = useRef<ScrollView>(null)

  useEffect(() => { if (bookId) api.get(`/books/${bookId}`).then(r => setBook(r.data)).catch(() => {}) }, [bookId])

  const send = async (text: string) => {
    const message = text.trim()
    if (!message || loading) return
    const history = messages.filter(m => !m.failed).map(({ role, content }) => ({ role, content }))
    setInput('')
    setMessages(m => [...m, { role: 'user', content: message }])
    setLoading(true)
    try {
      const res = await api.post('/chatbot/', { message, book_id: bookId ?? null, conversation_history: history, spoiler_safe: spoilerSafe })
      setMessages(m => [...m, { role: 'assistant', content: res.data.response }])
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', content: errorText(e, 'No answer came back. Check your connection, then send your question again.'), failed: true }])
    } finally { setLoading(false) }
  }

  const ideas = bookId
    ? ['What is this book about?', 'What are its main themes?', 'Who would enjoy this?', 'What should I read after it?']
    : ['Recommend me a mystery novel', 'What are the best sci-fi books of all time?', 'What should I read after Dune?', 'Explain the themes of 1984']

  return (
    <Screen fixed>
      <View style={{ paddingHorizontal: 18, borderBottomWidth: 1, borderColor: C.line, height: 48, justifyContent: 'center' }}>
        <View style={{ marginBottom: -12 }}><Check value={spoilerSafe} onChange={setSpoilerSafe}>Keep answers free of spoilers</Check></View>
      </View>
      <ScrollView ref={log} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 18, flexGrow: 1 }} onContentSizeChange={() => { if (messages.length) log.current?.scrollToEnd({ animated: true }) }}>
        {messages.length === 0 && (
          <View style={{ marginVertical: 'auto', gap: 22 }}>
            <T kind="h1">{book ? `What do you want to know about ${book.title}?` : bookId ? 'What do you want to know about this book?' : 'What would you like to talk about?'}</T>
            <Chips items={ideas.map(i => ({ value: i, label: i }))} onPress={send} />
          </View>
        )}
        {messages.map((m, i) => m.role === 'user' ? (
          <View key={i} style={{ alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: '#4F46E5', borderRadius: 16, borderBottomRightRadius: 4, paddingHorizontal: 15, paddingVertical: 10 }}><T selectable>{m.content}</T></View>
        ) : <T key={i} kind="soft" selectable style={m.failed && { color: '#FCA5A5' }}>{formatAnswer(m.content)}</T>)}
        {loading && <ActivityIndicator accessibilityLabel="Thinking" color={C.purpleSoft} style={{ alignSelf: 'flex-start' }} />}
      </ScrollView>
      <Composer value={input} onChange={setInput} onSend={() => send(input)} busy={loading} placeholder="Ask about a book or author" bottom={bookId ? insets.bottom : 0} />
    </Screen>
  )
}
