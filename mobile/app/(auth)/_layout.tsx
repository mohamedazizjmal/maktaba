import { Stack } from 'expo-router'
import { C } from '../../lib/theme'

export const unstable_settings = { initialRouteName: 'login' }

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground } }} />
}
