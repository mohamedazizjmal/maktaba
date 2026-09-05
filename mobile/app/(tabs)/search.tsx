import { useState } from 'react'
import {
  View, Text, TextInput, FlatList, StyleSheet,
  TouchableOpacity, Image, ActivityIndicator, Alert
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../../lib/api'

const GENRES = ['Fantasy', 'Sci-Fi', 'Mystery', 'Romance', 'Self-Help', 'History', 'Biography']

export default function SearchScreen() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const search = async (q: string) => {
    if (!q.trim()) return
    setLoading(true)
    try {
      const res = await api.get(`/books/search?q=${q}&limit=20`)
      setResults(res.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const addToShelf = async (book: any, shelf_type: string) => {
    try {
      const saved = await api.post(`/books/save?ol_id=${book.open_library_id}`)
      await api.post('/shelves/', { book_id: saved.data.id, shelf_type, progress_pages: 0 })
      Alert.alert('✅', `Added to ${shelf_type.replace(/_/g, ' ')}!`)
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Error')
    }
  }

  const openBook = async (book: any) => {
    try {
      const saved = await api.post(`/books/save?ol_id=${book.open_library_id}`)
      router.push(`/book/${saved.data.id}`)
    } catch (e) { console.error(e) }
  }

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="#6B7280" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => search(query)}
          placeholder="Search any book..."
          placeholderTextColor="#4B5563"
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setResults([]) }}>
            <Ionicons name="close-circle" size={18} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Genre tags */}
      {results.length === 0 && !loading && (
        <View>
          <Text style={styles.sectionLabel}>Browse by genre</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={GENRES}
            keyExtractor={g => g}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.genreTag} onPress={() => { setQuery(item); search(item) }}>
                <Text style={styles.genreText}>{item}</Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 8 }}
          />
        </View>
      )}

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#A855F7" />
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={item => item.open_library_id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ gap: 12, paddingVertical: 12 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.bookCard} onPress={() => openBook(item)}>
            {item.cover_url ? (
              <Image source={{ uri: item.cover_url }} style={styles.cover} />
            ) : (
              <View style={[styles.cover, styles.placeholder]}>
                <Text style={{ fontSize: 36 }}>📚</Text>
              </View>
            )}
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.author} numberOfLines={1}>{item.authors?.[0]}</Text>
            <View style={styles.buttons}>
              {[
                { e: '📖', t: 'want_to_read' },
                { e: '📚', t: 'reading' },
                { e: '✅', t: 'read' },
              ].map(b => (
                <TouchableOpacity key={b.t} style={styles.btn} onPress={() => addToShelf(item, b.t)}>
                  <Text style={{ fontSize: 14 }}>{b.e}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', margin: 16, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  searchInput: { flex: 1, color: 'white', fontSize: 15 },
  sectionLabel: { color: '#6B7280', fontSize: 13, paddingHorizontal: 16, marginTop: 8 },
  genreTag: { backgroundColor: 'rgba(168,85,247,0.15)', borderWidth: 1, borderColor: 'rgba(168,85,247,0.3)', borderRadius: 50, paddingHorizontal: 16, paddingVertical: 8 },
  genreText: { color: '#A855F7', fontSize: 13, fontWeight: '500' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bookCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cover: { width: '100%', height: 200, resizeMode: 'cover' },
  placeholder: { backgroundColor: 'rgba(99,102,241,0.2)', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 12, fontWeight: '600', color: 'white', padding: 8, paddingBottom: 2 },
  author: { fontSize: 11, color: '#6B7280', paddingHorizontal: 8, paddingBottom: 6 },
  buttons: { flexDirection: 'row', gap: 4, padding: 8, paddingTop: 0 },
  btn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 6, padding: 6, alignItems: 'center' },
})