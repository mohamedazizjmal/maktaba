import { useEffect } from 'react'
import { AppState, Image, View } from 'react-native'
import { Tabs, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Ionicons from '@expo/vector-icons/Ionicons'
import { IconButton, S, T } from '../../components/ui'
import api from '../../lib/api'
import { checkUnread, useUnread } from '../../lib/notices'
import { C, F } from '../../lib/theme'
import { useAuthStore } from '../../store/authStore'

function HeaderButtons() {
  const router = useRouter()
  const unread = useUnread(s => s.unread)
  return (
    <View style={{ flexDirection: 'row', paddingRight: 8 }}>
      <IconButton name="search" label="Find a book" onPress={() => router.push('/search')} />
      <IconButton name="notifications-outline" label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread} onPress={() => router.push('/notifications')} />
    </View>
  )
}
const Brand = () => <View style={[S.row, { gap: 9 }]}><Image source={require('../../assets/logo.png')} style={{ width: 34, height: 34 }} /><T kind="h3" style={{ fontSize: 18 }}>Maktaba</T></View>

type Icon = React.ComponentProps<typeof Ionicons>['name']
const TABS: [string, string, Icon][] = [
  ['home', 'Home', 'home'], ['library', 'Library', 'library'], ['chat', 'Ask AI', 'chatbubble-ellipses'], ['social', 'Social', 'people'], ['profile', 'Profile', 'person'],
]

export default function TabsLayout() {
  const setUser = useAuthStore(s => s.setUser)
  const { bottom } = useSafeAreaInsets()
  useEffect(() => {
    api.get('/auth/me').then(r => setUser(r.data)).catch(() => {})
    checkUnread()
    const timer = setInterval(() => { if (AppState.currentState === 'active') checkUnread() }, 60_000)
    const sub = AppState.addEventListener('change', s => { if (s === 'active') checkUnread() })
    return () => { clearInterval(timer); sub.remove() }
  }, [setUser])

  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: C.ink }, headerTintColor: C.text, headerShadowVisible: false, headerTitleAlign: 'left',
      headerTitleStyle: { fontFamily: F.display, fontSize: 19 }, headerRight: HeaderButtons,
      tabBarStyle: { backgroundColor: C.ink, borderTopColor: C.line, height: 60 + bottom, paddingTop: 4 }, tabBarActiveTintColor: C.purpleSoft, tabBarInactiveTintColor: C.muted,
      tabBarLabelStyle: { fontFamily: F.medium, fontSize: 11.5 },
    }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{
          title, headerTitle: name === 'home' ? Brand : title,
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? icon : (`${icon}-outline` as Icon)} size={size} color={color} />,
        }} />
      ))}
    </Tabs>
  )
}
