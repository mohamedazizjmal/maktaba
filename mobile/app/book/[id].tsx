import { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, Image,
  TouchableOpacity, ActivityIndicator, Alert
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import api from '../../lib/api'

export default function BookScreen() {
  const { id } = useLocalSearchParams()
  const router = useRouter()
  const [book, setBook] = useState<any>(null)
  const [reviews, setReviews] = useState<any[]>([])
  const [shelfType, setShelfType] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBook()
    fetchReviews()
    checkShelf()
  }, [id])

  const fetchBook = async () => {
    try {
      const res = await api.get(`/books/${id}`)
      setBook(res.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/reviews/book/${id}`)
      setReviews(res.data)
    } catch (e) { console.error(e) }
  }

  const checkShelf = async () => {
    try {
      const res = await api.get('/shelves/')
      const shelf = res.data.find((s: any) => s.book_id === id)
      if (shelf) setShelfType(shelf.shelf_type)
    } catch (e) { console.error(e) }
  }

  const addToShelf = async (type: string) => {
    try {
      await api.post('/shelves/', { book_id: id, shelf_type: type, progress_pages: 0 })
      setShelfType(type)
      Alert.alert('✅', `Added to ${type.replace(/_/g, ' ')}!`)
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Error')
    }
  }

  if (loading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#A855F7" />
    </View>
  )

  if (!book) return (
    <View style={styles.centered}>
      <Text style={{ color: 'white', fontSize: 48 }}>📚</Text>
      <Text style={{ color: '#6B7280', marginTop: 8 }}>Book not found</Text>
    </View>
  )

  return (
    <ScrollView style={styles.container}>
      {/* Cover & Info */}
      <View style={styles.header}>
        {book.cover_url ? (
          <Image source={{ uri: book.cover_url }} style={styles.cover} />
        ) : (
          <View style={[styles.cover, styles.placeholder]}>
            <Text style={{ fontSize: 48 }}>📚</Text>
          </View>
        )}
        <Text style={styles.title}>{book.title}</Text>
        <Text style={styles.authors}>{book.authors?.join(', ') || 'Unknown author'}</Text>

        {/* Meta */}
        <View style={styles.meta}>
          {book.publish_year && <Text style={styles.metaItem}>📅 {book.publish_year}</Text>}
          {book.page_count && <Text style={styles.metaItem}>📄 {book.page_count} pages</Text>}
          {book.average_rating > 0 && <Text style={styles.metaItem}>⭐ {book.average_rating.toFixed(1)}</Text>}
        </View>

        {/* Shelf buttons */}
        <View style={styles.shelfButtons}>
          {[
            { type: 'want_to_read', label: '📖 Want', color: '#3B82F6' },
            { type: 'reading', label: '📚 Reading', color: '#6366F1' },
            { type: 'read', label: '✅ Read', color: '#10B981' },
          ].map(btn => (
            <TouchableOpacity key={btn.type} onPress={() => addToShelf(btn.type)} style={[
              styles.shelfBtn,
              shelfType === btn.type && { backgroundColor: btn.color, borderColor: btn.color }
            ]}>
              <Text style={styles.shelfBtnText}>{btn.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI Chat */}
        <TouchableOpacity onPress={() => router.push('/(tabs)/chat')} style={styles.aiBtn}>
          <LinearGradient colors={['rgba(168,85,247,0.2)', 'rgba(99,102,241,0.2)']} style={styles.aiGradient}>
            <Text style={styles.aiBtnText}>🤖 Ask AI about this book</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Description */}
      {book.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About this book</Text>
          <Text style={styles.description}>{book.description}</Text>
        </View>
      )}

      {/* Reviews */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
        {reviews.length === 0 ? (
          <Text style={styles.emptyText}>No reviews yet — be the first!</Text>
        ) : (
          reviews.map(review => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <LinearGradient colors={['#6366F1', '#A855F7']} style={styles.reviewAvatar}>
                  <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>
                    {review.username?.[0]?.toUpperCase()}
                  </Text>
                </LinearGradient>
                <View>
                  <Text style={styles.reviewUsername}>@{review.username}</Text>
                  <Text style={styles.reviewRating}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</Text>
                </View>
              </View>
              {review.contains_spoiler && (
                <Text style={styles.spoilerBadge}>⚠️ Spoiler</Text>
              )}
              {review.content && (
                <Text style={styles.reviewContent}>{review.content}</Text>
              )}
            </View>
          ))
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0B1E' },
  header: { alignItems: 'center', padding: 24, paddingTop: 32 },
  cover: { width: 160, height: 230, borderRadius: 12, marginBottom: 20, shadowColor: '#A855F7', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 10 },
  placeholder: { backgroundColor: 'rgba(99,102,241,0.2)', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: 'white', textAlign: 'center', marginBottom: 8 },
  authors: { fontSize: 15, color: '#9CA3AF', marginBottom: 16 },
  meta: { flexDirection: 'row', gap: 12, marginBottom: 20, flexWrap: 'wrap', justifyContent: 'center' },
  metaItem: { color: '#6B7280', fontSize: 13, backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50 },
  shelfButtons: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' },
  shelfBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.06)' },
  shelfBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  aiBtn: { width: '100%', marginTop: 8 },
  aiGradient: { borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(168,85,247,0.3)' },
  aiBtnText: { color: '#A855F7', fontSize: 14, fontWeight: '600' },
  section: { margin: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  sectionTitle: { color: 'white', fontSize: 16, fontWeight: '700', marginBottom: 12 },
  description: { color: '#9CA3AF', fontSize: 14, lineHeight: 22 },
  emptyText: { color: '#6B7280', fontSize: 14 },
  reviewCard: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', paddingBottom: 16, marginBottom: 16 },
  reviewHeader: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 8 },
  reviewAvatar: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  reviewUsername: { color: 'white', fontSize: 13, fontWeight: '600' },
  reviewRating: { color: '#F59E0B', fontSize: 12 },
  spoilerBadge: { color: '#EF4444', fontSize: 11, backgroundColor: 'rgba(239,68,68,0.15)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 50, alignSelf: 'flex-start', marginBottom: 8 },
  reviewContent: { color: '#9CA3AF', fontSize: 13, lineHeight: 20 },
})