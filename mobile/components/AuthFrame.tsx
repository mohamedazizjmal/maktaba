import { Image, View } from 'react-native'
import { C } from '../lib/theme'
import { Screen, T } from './ui'

export default function AuthFrame({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <Screen edgeTop center>
      <Image source={require('../assets/logo.png')} accessibilityLabel="Maktaba" style={{ width: 92, height: 92, marginBottom: 20 }} />
      <T kind="h1">{title}</T>
      <T style={{ color: C.muted, marginTop: 6, marginBottom: 26 }}>{intro}</T>
      <View>{children}</View>
    </Screen>
  )
}
