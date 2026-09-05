import { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator
} from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

export default function ProfileScreen() {
  const router = useRouter()
  const { logout } = useAuthStore()
  const [profile, setProfile] = useState<any>(null)
  const [shelves, setShelves] = useState<any[]>([])
  const [reviews, setReviews] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [profileRes, shelvesRes, reviewsRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/shelves/'),
        api.get('/reviews/me'),
      ])
      setProfile(profileRes.data)
      setShelves(shelvesRes.data)
      setReviews(reviewsRes.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const handleLogout = async () => {
    await logout()
    router.replace('/(auth)/login')
  }

  const totalBooks = shelves.length
  const readBooks = shelves.filter(s => s.shelf_type === 'read').length
  const readingBooks = shelves.filter(s => s.shelf_type === 'reading').length
  const wantToRead = shelves.filter(s => s.shelf_type === 'want_to_read').length
  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—'

  if (loading) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color="#A855F7" />
    </View>
  )

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <LinearGradient colors={['rgba(99,102,241,0.2)', 'rgba(168,85,247,0.1)', 'transparent']} style={styles.header}>
        <LinearGradient colors={['#6366F1', '#A855F7']} style={styles.avatar}>
          <Text style={styles.avatarText}>
            {profile?.full_name?.[0]?.toUpperCase() || profile?.username?.[0]?.toUpperCase() || '?'}
          </Text>
        </LinearGradient>
        <Text style={styles.name}>{profile?.full_name || profile?.username}</Text>
        <Text style={styles.username}>@{profile?.username}</Text>
        <Text style={styles.email}>{profile?.email}</Text>
      </LinearGradient>

      {/* Stats */}
      <View style={styles.statsGrid}>
        {[
          { label: 'Total Books', value: totalBooks, color: '#6366F1' },
          { label: 'Books Read', value: readBooks, color: '#10B981' },
          { label: 'Reading Now', value: readingBooks, color: '#3B82F6' },
          { label: 'Want to Read', value: wantToRead, color: '#A855F7' },
          { label: 'Reviews', value: reviews.length, color: '#F59E0B' },
          { label: 'Avg Rating', value: avgRating, color: '#EF4444' },
        ].map(stat => (
          <View key={stat.label} style={styles.statCard}>
            <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* Reading Progress */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reading Progress</Text>
        {totalBooks === 0 ? (
          <Text style={styles.emptyText}>No books yet — start reading!</Text>
        ) : (
          [
            { label: 'Read', count: readBooks, color: '#10B981' },
            { label: 'Reading', count: readingBooks, color: '#6366F1' },
            { label: 'Want to Read', count: wantToRead, color: '#A855F7' },
          ].map(item => (
            <View key={item.label} style={styles.progressRow}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>{item.label}</Text>
                <Text style={styles.progressCount}>{item.count}</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, {
                  width: `${totalBooks > 0 ? (item.count / totalBooks) * 100 : 0}%` as any,
                  backgroundColor: item.color,
                }]} />
              </View>
            </View>
          ))
        )}
      </View>

      {/* Recent Reviews */}
      {reviews.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Reviews</Text>
          {reviews.slice(0, 3).map(review => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewBook} numberOfLines={1}>{review.book_title}</Text>
                <Text style={styles.reviewRating}>{'★'.repeat(review.rating)}</Text>
              </View>
              {review.content && (
                <Text style={styles.reviewContent} numberOfLines={2}>{review.content}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Logout */}
      <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0B1E' },
  header: { alignItems: 'center', padding: 32, paddingTop: 40 },
  avatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16, shadowColor: '#A855F7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  avatarText: { fontSize: 32, fontWeight: '800', color: 'white' },
  name: { fontSize: 22, fontWeight: '800', color: 'white', marginBottom: 4 },
  username: { fontSize: 14, color: '#818CF8', marginBottom: 4 },
  email: { fontSize: 13, color: '#6B7280' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  statCard: { width: '30%', flex: 1, minWidth: '30%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  statValue: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  statLabel: { fontSize: 10, color: '#6B7280', textAlign: 'center' },
  section: { margin: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  sectionTitle: { color: 'white', fontSize: 16, fontWeight: '700', marginBottom: 16 },
  emptyText: { color: '#6B7280', fontSize: 14 },
  progressRow: { marginBottom: 14 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { color: '#9CA3AF', fontSize: 13 },
  progressCount: { color: 'white', fontSize: 13, fontWeight: '600' },
  progressBar: { height: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 50, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 50 },
  reviewCard: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', paddingBottom: 12, marginBottom: 12 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reviewBook: { color: 'white', fontSize: 13, fontWeight: '600', flex: 1 },
  reviewRating: { color: '#F59E0B', fontSize: 12 },
  reviewContent: { color: '#9CA3AF', fontSize: 12, lineHeight: 18 },
  logoutBtn: { margin: 16, backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', borderRadius: 12, padding: 16, alignItems: 'center' },
  logoutText: { color: '#EF4444', fontSize: 15, fontWeight: '600' },
})