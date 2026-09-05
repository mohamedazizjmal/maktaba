import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: '#0D0B1E' },
      headerTintColor: '#fff',
      tabBarStyle: {
        backgroundColor: '#0D0B1E',
        borderTopColor: 'rgba(255,255,255,0.06)',
        paddingBottom: 8,
        height: 60,
      },
      tabBarActiveTintColor: '#A855F7',
      tabBarInactiveTintColor: '#4B5563',
    }}>
      <Tabs.Screen name="home" options={{
        title: 'Home',
        tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
        headerTitle: '📚 Maktaba',
      }} />
      <Tabs.Screen name="search" options={{
        title: 'Discover',
        tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
      }} />
      <Tabs.Screen name="library" options={{
        title: 'Library',
        tabBarIcon: ({ color, size }) => <Ionicons name="library" size={size} color={color} />,
      }} />
      <Tabs.Screen name="chat" options={{
        title: 'AI Chat',
        tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses" size={size} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
      }} />
    </Tabs>
  )
}