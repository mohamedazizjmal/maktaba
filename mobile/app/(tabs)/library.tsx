import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, RefreshControl, ScrollView
} from 'react-native'
import { useRouter } from 'expo-router'
import api from '../../lib/api'

const TABS = [
  { key: 'reading', label: '📚 Reading', color: '#6366F1' },
  { key: 'want_to_read', label: '📖 Want to Read', color: '#3B82F6' },
  { key: 'read', label: '✅ Read', color: '#10B981' },
]

export default function LibraryScreen() {
  const router = useRouter()
  const [shelves, setShelves] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState('reading')
  const [refreshing, setRefreshing] = useState(false)

  const fetchShelves = useCallback(async () => {
    try {
      const res = await api.get('/shelves/')
      setShelves(res.data)
    } catch (e) { console.error(e) }
    finally { setRefreshing(false) }
  }, [])

  useEffect(() => { fetchShelves() }, [])

  const filtered = shelves.filter(s => s.shelf_type === activeTab)
  const activeColor = TABS.find(t => t.key === activeTab)?.color || '#6366F1'

  return (
    <View style={styles.container}>
      {/* Tab selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
        <View style={styles.tabs}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && { backgroundColor: tab.color }]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && { color: 'white' }]}>
                {tab.label}
                <Text style={styles.tabCount}> ({shelves.filter(s => s.shelf_type === tab.key).length})</Text>
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>📚</Text>
          <Text style={styles.emptyText}>No books here yet</Text>
          <Text style={styles.emptySubtext}>Search for books and add them!</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchShelves() }} tintColor="#A855F7" />}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.bookRow, { borderLeftColor: activeColor }]}
              onPress={() => router.push(`/book/${item.book_id}`)}
            >
              {item.book_cover ? (
                <Image source={{ uri: item.book_cover }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, styles.placeholder]}>
                  <Text style={{ fontSize: 20 }}>📚</Text>
                </View>
              )}
              <View style={styles.bookInfo}>
                <Text style={styles.bookTitle} numberOfLines={2}>{item.book_title || 'Unknown'}</Text>
                <Text style={styles.bookAuthor} numberOfLines={1}>{item.book_authors?.join(', ')}</Text>
                {item.progress_pages > 0 && (
                  <Text style={styles.progress}>Page {item.progress_pages}</Text>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  tabScroll: { maxHeight: 60 },
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  tabText: { color: '#6B7280', fontSize: 13, fontWeight: '600' },
  tabCount: { fontWeight: '400' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: 'white', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  emptySubtext: { color: '#6B7280', fontSize: 14 },
  bookRow: { flexDirection: 'row', gap: 12, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderLeftWidth: 3 },
  cover: { width: 60, height: 85, resizeMode: 'cover' },
  placeholder: { backgroundColor: 'rgba(99,102,241,0.2)', justifyContent: 'center', alignItems: 'center' },
  bookInfo: { flex: 1, justifyContent: 'center', paddingVertical: 12, paddingRight: 12 },
  bookTitle: { color: 'white', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  bookAuthor: { color: '#6B7280', fontSize: 12, marginBottom: 4 },
  progress: { color: '#A855F7', fontSize: 11 },
})