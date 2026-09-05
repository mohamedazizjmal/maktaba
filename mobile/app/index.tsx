import { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { View, ActivityIndicator } from 'react-native'
import { useAuthStore } from '../store/authStore'

export default function Index() {
  const router = useRouter()
  const { token, loadAuth } = useAuthStore()

  useEffect(() => {
    const check = async () => {
      await loadAuth()
      if (token) {
        router.replace('/(tabs)/home')
      } else {
        router.replace('/(auth)/login')
      }
    }
    check()
  }, [])

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0B1E' }}>
      <ActivityIndicator size="large" color="#A855F7" />
    </View>
  )
}