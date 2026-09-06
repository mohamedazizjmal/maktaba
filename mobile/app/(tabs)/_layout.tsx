import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { View, Text, Image } from 'react-native'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: '#0D0B1E' },
      headerTintColor: '#fff',
      headerTitleStyle: { fontWeight: '700' },
      tabBarStyle: {
        backgroundColor: '#0D0B1E',
        borderTopColor: 'rgba(255,255,255,0.06)',
        paddingBottom: 8,
        height: 64,
      },
      tabBarActiveTintColor: '#A855F7',
      tabBarInactiveTintColor: '#4B5563',
      tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
    }}>
      <Tabs.Screen name="home" options={{
        title: 'Home',
        headerTitle: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 22 }}>📚</Text>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '800' }}>Maktaba</Text>
          </View>
        ),
        tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
      }} />
      <Tabs.Screen name="search" options={{
        title: 'Discover',
        headerTitle: '🔍 Discover',
        tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
      }} />
      <Tabs.Screen name="library" options={{
        title: 'Library',
        headerTitle: '📚 My Library',
        tabBarIcon: ({ color, size }) => <Ionicons name="library" size={size} color={color} />,
      }} />
      <Tabs.Screen name="chat" options={{
        title: 'AI Chat',
        headerTitle: '🤖 AI Chat',
        tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses" size={size} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        headerTitle: '👤 Profile',
        tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
      }} />
    </Tabs>
  )
}