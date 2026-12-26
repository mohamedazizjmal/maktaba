import { useEffect } from 'react'
import { View } from 'react-native'
import { Stack } from 'expo-router'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { Alexandria_600SemiBold } from '@expo-google-fonts/alexandria/600SemiBold'
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular'
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic'
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium'
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold'
import { ToastHost } from '../components/ui'
import { wakeServer } from '../lib/api'
import { C, F } from '../lib/theme'
import { useAuthStore } from '../store/authStore'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const { token, ready, loadAuth } = useAuthStore()
  const [loaded, error] = useFonts({ Alexandria_600SemiBold, Figtree_400Regular, Figtree_400Regular_Italic, Figtree_500Medium, Figtree_700Bold })
  const open = ready && (loaded || !!error)

  useEffect(() => { wakeServer(); loadAuth() }, [loadAuth])
  useEffect(() => { if (open) SplashScreen.hideAsync() }, [open])
  if (!open) return null

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: C.ink }, headerTintColor: C.text, headerShadowVisible: false,
        headerTitleStyle: { fontFamily: F.display, fontSize: 17 }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: C.ground },
      }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Protected guard={!token}><Stack.Screen name="(auth)" options={{ headerShown: false }} /></Stack.Protected>
        <Stack.Protected guard={!!token}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Maktaba' }} />
          <Stack.Screen name="search" options={{ title: 'Find a book' }} />
          <Stack.Screen name="book/[id]" options={{ title: '' }} />
          <Stack.Screen name="ask/[book]" options={{ title: 'Ask AI' }} />
          <Stack.Screen name="reader/[username]" options={{ title: '' }} />
          <Stack.Screen name="clubs/index" options={{ title: 'Book clubs' }} />
          <Stack.Screen name="clubs/[id]" options={{ title: '' }} />
          <Stack.Screen name="goals" options={{ title: 'Reading goal' }} />
          <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
          <Stack.Screen name="account" options={{ title: 'Account' }} />
        </Stack.Protected>
        <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
      </Stack>
      <ToastHost />
    </View>
  )
}
