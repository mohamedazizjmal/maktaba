import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, RefreshControl, ActivityIndicator, FlatList
} from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

const SECTIONS = [
  { title: '🔥 Trending', query: 'bestseller 2024' },
  { title: '🚀 Science Fiction', query: 'science fiction' },
  { title: '🔍 Mystery', query: 'mystery thriller' },
  { title: '🧙 Fantasy', query: 'fantasy epic' },
  { title: '📈 Self Development', query: 'self help' },
  { title: '💑 Romance', query: 'romance novel' },
]

interface Book {
  open_library_id: string
  title: string
  authors: string[]
  cover_url: string | null
  publish_year: number | null
}

export default function HomeScreen() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [profile, setProfile] = useState<any>(null)
  const [shelves, setShelves] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [sections, setSections] = useState<{ title: string, books: Book[] }[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    try {
      const [profileRes, shelvesRes, recsRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/shelves/'),
        api.get('/recommendations/'),
      ])
      setProfile(profileRes.data)
      setShelves(shelvesRes.data)
      setRecommendations(recsRes.data.recommendations || [])

      // Fetch book sections
      const sectionResults = await Promise.all(
        SECTIONS.slice(0, 4).map(async (s) => {
          try {
            const res = await api.get(`/books/search?q=${s.query}&limit=8`)
            return { title: s.title, books: res.data }
          } catch {
            return { title: s.title, books: [] }
          }
        })
      )
      setSections(sectionResults.filter(s => s.books.length > 0))
    } catch (e) { console.error(e) }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchAll() }, [])

  const onRefresh = () => { setRefreshing(true); fetchAll() }

  const openBook = async (book: Book) => {
    try {
      const saved = await api.post(`/books/save?ol_id=${book.open_library_id}`)
      router.push(`/book/${saved.data.id}`)
    } catch (e) { console.error(e) }
  }

  const addToShelf = async (book: Book, shelf_type: string) => {
    try {
      const saved = await api.post(`/books/save?ol_id=${book.open_library_id}`)
      await api.post('/shelves/', { book_id: saved.data.id, shelf_type, progress_pages: 0 })
      fetchAll()
    } catch (e) { console.error(e) }
  }

  const BookCard = ({ book }: { book: Book }) => (
    <TouchableOpacity style={styles.bookCard} onPress={() => openBook(book)}>
      {book.cover_url ? (
        <Image source={{ uri: book.cover_url }} style={styles.bookCover} />
      ) : (
        <View style={[styles.bookCover, styles.bookCoverPlaceholder]}>
          <Text style={{ fontSize: 32 }}>📚</Text>
        </View>
      )}
      <Text style={styles.bookTitle} numberOfLines={2}>{book.title}</Text>
      <Text style={styles.bookAuthor} numberOfLines={1}>{book.authors?.[0] || ''}</Text>
      <View style={styles.shelfButtons}>
        {[
          { emoji: '📖', type: 'want_to_read' },
          { emoji: '📚', type: 'reading' },
          { emoji: '✅', type: 'read' },
        ].map(btn => (
          <TouchableOpacity
            key={btn.type}
            onPress={() => addToShelf(book, btn.type)}
            style={styles.shelfBtn}
          >
            <Text style={{ fontSize: 14 }}>{btn.emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </TouchableOpacity>
  )

  if (loading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#A855F7" />
      <Text style={styles.loadingText}>Loading your library...</Text>
    </View>
  )

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#A855F7" />}
    >
      {/* Hero */}
      <LinearGradient colors={['rgba(99,102,241,0.2)', 'rgba(168,85,247,0.1)', 'transparent']} style={styles.hero}>
        <Text style={styles.greeting}>{greeting},</Text>
        <Text style={styles.userName}>{profile?.full_name?.split(' ')[0] || profile?.username} 👋</Text>
        <View style={styles.statsRow}>
          {[
            { label: 'Reading', count: shelves.filter(s => s.shelf_type === 'reading').length, color: '#6366F1' },
            { label: 'Read', count: shelves.filter(s => s.shelf_type === 'read').length, color: '#10B981' },
            { label: 'Want', count: shelves.filter(s => s.shelf_type === 'want_to_read').length, color: '#3B82F6' },
          ].map(stat => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={[styles.statCount, { color: stat.color }]}>{stat.count}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Currently Reading */}
      {shelves.filter(s => s.shelf_type === 'reading').length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📖 Currently Reading</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={shelves.filter(s => s.shelf_type === 'reading')}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.currentlyReadingCard}
                onPress={() => router.push(`/book/${item.book_id}`)}
              >
                {item.book_cover ? (
                  <Image source={{ uri: item.book_cover }} style={styles.currentlyReadingCover} />
                ) : (
                  <View style={[styles.currentlyReadingCover, styles.bookCoverPlaceholder]}>
                    <Text style={{ fontSize: 24 }}>📚</Text>
                  </View>
                )}
                <Text style={styles.bookTitle} numberOfLines={2}>{item.book_title}</Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          />
        </View>
      )}

      {/* AI Recommendations */}
      {recommendations.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🤖 For You</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={recommendations}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.bookCard} onPress={() => router.push(`/book/${item.id}`)}>
                {item.cover_url ? (
                  <Image source={{ uri: item.cover_url }} style={styles.bookCover} />
                ) : (
                  <View style={[styles.bookCover, styles.bookCoverPlaceholder]}>
                    <Text style={{ fontSize: 32 }}>📚</Text>
                  </View>
                )}
                <Text style={styles.bookTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.bookAuthor} numberOfLines={1}>{item.authors?.[0] || ''}</Text>
                <Text style={styles.reasonTag}>{item.reason}</Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          />
        </View>
      )}

      {/* Book Sections */}
      {sections.map(section => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={section.books}
            keyExtractor={item => item.open_library_id}
            renderItem={({ item }) => <BookCard book={item} />}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          />
        </View>
      ))}

      <View style={{ height: 24 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0B1E' },
  loadingText: { color: '#6B7280', marginTop: 12, fontSize: 14 },
  hero: { padding: 24, paddingTop: 32 },
  greeting: { fontSize: 16, color: '#9CA3AF', marginBottom: 4 },
  userName: { fontSize: 28, fontWeight: '800', color: 'white', marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 20 },
  statItem: { alignItems: 'center' },
  statCount: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 2 },
  section: { marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: 'white', marginBottom: 12, paddingHorizontal: 16 },
  bookCard: { width: 140, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  bookCover: { width: 140, height: 190, resizeMode: 'cover' },
  bookCoverPlaceholder: { backgroundColor: 'rgba(99,102,241,0.2)', justifyContent: 'center', alignItems: 'center' },
  bookTitle: { fontSize: 12, fontWeight: '600', color: 'white', padding: 8, paddingBottom: 2 },
  bookAuthor: { fontSize: 11, color: '#6B7280', paddingHorizontal: 8, paddingBottom: 6 },
  shelfButtons: { flexDirection: 'row', gap: 4, padding: 8, paddingTop: 4 },
  shelfBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 6, padding: 6, alignItems: 'center' },
  reasonTag: { fontSize: 10, color: '#818CF8', paddingHorizontal: 8, paddingBottom: 8 },
  currentlyReadingCard: { width: 120, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(99,102,241,0.3)' },
  currentlyReadingCover: { width: 120, height: 160, resizeMode: 'cover' },
})