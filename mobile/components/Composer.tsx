import { Pressable, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Ionicons from '@expo/vector-icons/Ionicons'
import { ACTION, C } from '../lib/theme'
import { S } from './ui'

/** The message box at the bottom of both chats. */
export default function Composer({ value, onChange, onSend, busy, placeholder, bottom = 0 }: { value: string; onChange: (v: string) => void; onSend: () => void; busy?: boolean; placeholder: string; bottom?: number }) {
  const off = busy || !value.trim()
  return (
    <View style={[S.row, { alignItems: 'flex-end', gap: 10, padding: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderColor: C.line, backgroundColor: 'rgba(13,11,30,0.85)' }]}>
      <TextInput aria-label={placeholder} placeholder={placeholder} placeholderTextColor="#8587A0" selectionColor={C.purple} value={value} onChangeText={onChange} multiline maxLength={2000} style={[S.input, { flex: 1, maxHeight: 130 }]} />
      <Pressable role="button" aria-label="Send" accessibilityState={{ disabled: off }} disabled={off} onPress={onSend} style={{ width: 50, height: 50, borderRadius: 11, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: off ? 0.45 : 1 }}>
        <LinearGradient colors={ACTION} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <Ionicons name="send" size={20} color="#fff" />
      </Pressable>
    </View>
  )
}
