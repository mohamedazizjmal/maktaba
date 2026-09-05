import { useState, useRef, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import api from '../../lib/api'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'Recommend me a mystery novel 🔍',
  'Best sci-fi books of all time 🚀',
  'What should I read after Dune?',
  'Explain themes of 1984 🤔',
]

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi! I'm Maktaba's AI 📚 Ask me anything about books!" }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [spoilerSafe, setSpoilerSafe] = useState(true)
  const listRef = useRef<FlatList>(null)

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }, [messages])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)
    try {
      const res = await api.post('/chatbot/', {
        message: userMsg,
        conversation_history: messages,
        spoiler_safe: spoilerSafe
      })
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, an error occurred. Please try again!' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Spoiler toggle */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🤖 Maktaba AI</Text>
        <TouchableOpacity
          style={[styles.toggle, spoilerSafe && styles.toggleActive]}
          onPress={() => setSpoilerSafe(!spoilerSafe)}
        >
          <Text style={styles.toggleText}>
            {spoilerSafe ? '🔒 Spoiler-safe ON' : '🔓 Spoiler-safe OFF'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Suggestions */}
      {messages.length === 1 && (
        <View style={styles.suggestions}>
          {SUGGESTIONS.map(s => (
            <TouchableOpacity key={s} style={styles.suggestionBtn} onPress={() => setInput(s)}>
              <Text style={styles.suggestionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(_, i) => i.toString()}
        contentContainerStyle={styles.messageList}
        renderItem={({ item }) => (
          <View style={[styles.messageRow, item.role === 'user' ? styles.userRow : styles.aiRow]}>
            {item.role === 'assistant' && (
              <LinearGradient colors={['#6366F1', '#A855F7']} style={styles.aiAvatar}>
                <Text style={{ fontSize: 14 }}>🤖</Text>
              </LinearGradient>
            )}
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              {item.role === 'assistant' && (
                <Text style={styles.aiLabel}>Maktaba AI</Text>
              )}
              <Text style={styles.messageText}>{item.content}</Text>
            </View>
          </View>
        )}
        ListFooterComponent={loading ? (
          <View style={styles.aiRow}>
            <LinearGradient colors={['#6366F1', '#A855F7']} style={styles.aiAvatar}>
              <Text style={{ fontSize: 14 }}>🤖</Text>
            </LinearGradient>
            <View style={styles.aiBubble}>
              <ActivityIndicator size="small" color="#A855F7" />
            </View>
          </View>
        ) : null}
      />

      {/* Input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask anything about books..."
          placeholderTextColor="#4B5563"
          multiline
          onSubmitEditing={send}
        />
        <TouchableOpacity onPress={send} disabled={loading || !input.trim()}>
          <LinearGradient
            colors={input.trim() ? ['#6366F1', '#A855F7'] : ['#1F2937', '#1F2937']}
            style={styles.sendBtn}
          >
            <Text style={styles.sendText}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { color: 'white', fontSize: 16, fontWeight: '700' },
  toggle: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 50, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  toggleActive: { backgroundColor: 'rgba(168,85,247,0.2)', borderColor: 'rgba(168,85,247,0.4)' },
  toggleText: { color: '#9CA3AF', fontSize: 12 },
  suggestions: { padding: 12, gap: 8 },
  suggestionBtn: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: 12 },
  suggestionText: { color: '#9CA3AF', fontSize: 13 },
  messageList: { padding: 16, gap: 12 },
  messageRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  userRow: { justifyContent: 'flex-end' },
  aiRow: { justifyContent: 'flex-start' },
  aiAvatar: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  bubble: { maxWidth: '75%', borderRadius: 16, padding: 12 },
  userBubble: { backgroundColor: '#6366F1', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderBottomLeftRadius: 4 },
  aiLabel: { color: '#6B7280', fontSize: 10, marginBottom: 4 },
  messageText: { color: 'white', fontSize: 14, lineHeight: 20 },
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  input: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 12, color: 'white', fontSize: 14, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sendText: { color: 'white', fontSize: 18, fontWeight: '700' },
})