import { useEffect, useState } from 'react'
import {
  ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet,
  Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { authorsText, hash } from '../lib/books'
import { useToast } from '../lib/toast'
import { ACTION, C, CLOTHS, F } from '../lib/theme'
import Backdrop from './Backdrop'

type IconName = React.ComponentProps<typeof Ionicons>['name']

/* ---------- Text ---------- */
const TEXT = StyleSheet.create({
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.text },
  soft: { fontFamily: F.body, fontSize: 16, lineHeight: 25, color: C.soft },
  bold: { fontFamily: F.bold, fontSize: 16, lineHeight: 23, color: C.text },
  small: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  h1: { fontFamily: F.display, fontSize: 27, lineHeight: 36, color: C.text },
  h2: { fontFamily: F.display, fontSize: 20, lineHeight: 28, color: C.text },
  h3: { fontFamily: F.display, fontSize: 16, lineHeight: 23, color: C.text },
})
export function T({ kind = 'body', style, ...rest }: TextProps & { kind?: keyof typeof TEXT }) {
  return <Text role={kind[0] === 'h' ? 'heading' : undefined} {...rest} style={[TEXT[kind], style]} />
}
export const TextLink = ({ children, onPress, style }: { children: React.ReactNode; onPress: () => void; style?: StyleProp<TextStyle> }) =>
  <T role="link" onPress={onPress} suppressHighlighting style={[{ color: C.indigoSoft, fontFamily: F.medium, paddingVertical: 8 }, style]}>{children}</T>

/* ---------- Screen ---------- */
/** Background, scrolling and keyboard room for one screen. `fixed` leaves scrolling to the children. */
export function Screen({ children, fixed, refreshing, onRefresh, center, edgeTop }: { children: React.ReactNode; fixed?: boolean; refreshing?: boolean; onRefresh?: () => void; center?: boolean; edgeTop?: boolean }) {
  const insets = useSafeAreaInsets()
  const header = useHeaderHeight()
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <Backdrop />
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={header} style={{ flex: 1 }}>
        {fixed ? children : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ padding: 18, paddingBottom: 40 + insets.bottom, flexGrow: 1 }, edgeTop && { paddingTop: insets.top + 24 }, center && { justifyContent: 'center' }]}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.purpleSoft} colors={[C.purple]} progressBackgroundColor={C.raised} /> : undefined}>
            {children}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  )
}
export const Section = ({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <View style={{ marginTop: 34 }}>
    <View style={[S.row, { justifyContent: 'space-between', marginBottom: 10 }]}><T kind="h2" style={{ flexShrink: 1 }}>{title}</T>{action}</View>
    {children}
  </View>
)
export const Panel = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[S.panel, style]}>{children}</View>
export const Loading = () => <ActivityIndicator color={C.purpleSoft} size="large" style={{ marginVertical: 50 }} />

/** Explains a long wait instead of leaving people with a stuck button. */
export function SlowNote({ busy }: { busy: boolean }) { return busy ? <Note /> : null }
function Note() {
  const [slow, setSlow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setSlow(true), 4000); return () => clearTimeout(t) }, [])
  return slow ? <T kind="small" style={{ textAlign: 'center' }}>The server is waking up. The first visit can take up to a minute.</T> : null
}

export function Empty({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16, gap: 8 }}><T kind="h2" style={{ textAlign: 'center' }}>{title}</T><T style={{ color: C.muted, textAlign: 'center', marginBottom: 12 }}>{children}</T>{action}</View>
}

/* ---------- Controls ---------- */
export function Button({ children, onPress, primary, danger, small, busy, disabled, icon, style }: { children: string; onPress: () => void; primary?: boolean; danger?: boolean; small?: boolean; busy?: boolean; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const off = disabled || busy
  const color = danger ? C.red : '#fff'
  return (
    <Pressable role="button" aria-label={children} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress} hitSlop={small ? 5 : 0}
      style={({ pressed }) => [S.btn, small && S.btnSmall, danger && { borderColor: 'rgba(248,113,113,0.4)' }, primary && { borderWidth: 0 }, { opacity: off ? 0.5 : pressed ? 0.75 : 1 }, style]}>
      {primary && <LinearGradient colors={ACTION} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.3 }} style={StyleSheet.absoluteFill} />}
      {busy ? <ActivityIndicator color={color} size="small" /> : icon ? <Ionicons name={icon} size={small ? 16 : 19} color={color} /> : null}
      <Text style={{ fontFamily: F.bold, fontSize: small ? 14 : 16, color }}>{children}</Text>
    </Pressable>
  )
}
export function IconButton({ name, label, onPress, badge, color = C.soft }: { name: IconName; label: string; onPress: () => void; badge?: number; color?: string }) {
  return (
    <Pressable role="button" aria-label={label} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={name} size={23} color={color} />
      {!!badge && <View style={S.badge}><Text style={{ color: '#fff', fontSize: 11, fontFamily: F.bold }}>{badge > 9 ? '9+' : badge}</Text></View>}
    </Pressable>
  )
}
export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const [on, setOn] = useState(false)
  return (
    <View style={{ marginBottom: 16 }}>
      <T style={{ fontFamily: F.medium, fontSize: 15, marginBottom: 6 }}>{label}</T>
      <TextInput aria-label={label} placeholderTextColor="#8587A0" selectionColor={C.purple} {...rest} onFocus={() => setOn(true)} onBlur={() => setOn(false)}
        style={[S.input, rest.multiline && { minHeight: 96, textAlignVertical: 'top' }, on && { borderColor: C.indigoSoft }, style]} />
    </View>
  )
}
export function Chips<V extends string | number>({ items, value, onPress, small }: { small?: boolean; items: { value: V; label: string }[]; value?: V; onPress: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: small ? 6 : 8 }}>{items.map(i => (
      <Pressable key={i.value} role="button" aria-selected={i.value === value} onPress={() => onPress(i.value)} style={({ pressed }) => [S.chip, small && { paddingHorizontal: 10 }, i.value === value && S.chipOn, pressed && { opacity: 0.6 }]}>
        <Text style={{ fontFamily: F.medium, fontSize: small ? 13 : 14.5, color: i.value === value ? '#fff' : '#CFCFDD' }}>{i.label}</Text>
      </Pressable>
    ))}</View>
  )
}
export function Check({ children, value, onChange }: { children: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable role="checkbox" aria-checked={value} onPress={() => onChange(!value)} style={[S.row, { minHeight: 44, marginBottom: 12 }]}>
      <Ionicons name={value ? 'checkbox' : 'square-outline'} size={23} color={value ? C.indigoSoft : C.muted} /><T style={{ color: C.muted, flex: 1 }}>{children}</T>
    </Pressable>
  )
}
export function Tabs<V extends string>({ tabs, value, onChange }: { tabs: { key: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, borderBottomWidth: 1, borderColor: C.line, marginBottom: 20 }} contentContainerStyle={{ gap: 22 }}>{tabs.map(t => (
      <Pressable key={t.key} role="tab" aria-selected={t.key === value} onPress={() => onChange(t.key)} style={{ minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, borderColor: t.key === value ? C.purple : 'transparent' }}>
        <Text style={{ fontFamily: F.bold, fontSize: 15.5, color: t.key === value ? C.text : C.muted }}>{t.label}</Text>
      </Pressable>
    ))}</ScrollView>
  )
}

/* ---------- Books and people ---------- */
export function Cover({ src, title, authors, width }: { src?: string | null; title?: string | null; authors?: string[] | null; width: number }) {
  const [failed, setFailed] = useState<string | null>(null)
  const name = title || 'Untitled'
  const url = src && width < 160 ? src.replace('-L.jpg', '-M.jpg') : src
  const box = { width, height: width * 1.5 }
  const hasPicture = !!url && failed !== url
  return (
    <View style={[S.cover, box]}>
      {/* A cloth cover with the title, seen until the picture arrives or when there is none */}
      <View aria-hidden={hasPicture} style={[box, { backgroundColor: CLOTHS[hash(name) % CLOTHS.length], padding: width * 0.11, justifyContent: 'space-between' }]}>
        <Text allowFontScaling={false} numberOfLines={5} style={{ fontFamily: F.display, color: '#fff', fontSize: Math.max(8, width * 0.115), lineHeight: Math.max(11, width * 0.155) }}>{name}</Text>
        {width > 70 && <Text allowFontScaling={false} numberOfLines={2} style={{ fontFamily: F.body, color: 'rgba(255,255,255,0.85)', fontSize: width * 0.085 }}>{authorsText(authors)}</Text>}
      </View>
      {hasPicture && (
        <Image source={{ uri: url! }} accessibilityLabel={`Cover of ${name}`} resizeMode="cover" style={[box, { position: 'absolute' }]} onError={() => setFailed(url!)}
          // Open Library answers with a 1px image when it has no cover
          onLoad={e => { const s = e.nativeEvent?.source; if (s && s.width > 0 && s.width < 10) setFailed(url!) }} />
      )}
      <LinearGradient colors={['rgba(255,255,255,0.25)', 'rgba(0,0,0,0.25)', 'rgba(255,255,255,0.08)', 'transparent']} locations={[0, 0.3, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: width * 0.11 }} />
    </View>
  )
}
export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const star = (s: number) => <Ionicons key={s} name={s <= Math.round(value) ? 'star' : 'star-outline'} size={size} color={s <= Math.round(value) ? C.gold : '#6B6B88'} />
  if (!onChange) return <View accessible accessibilityLabel={`${value} out of 5 stars`} style={{ flexDirection: 'row', gap: 2 }}>{[1, 2, 3, 4, 5].map(star)}</View>
  return <View style={{ flexDirection: 'row' }}>{[1, 2, 3, 4, 5].map(s => <Pressable key={s} role="button" aria-label={`${s} star${s > 1 ? 's' : ''}`} aria-selected={s === value} onPress={() => onChange(s)} style={{ padding: 7 }}>{star(s)}</Pressable>)}</View>
}
export function Avatar({ name, size = 42 }: { name?: string | null; size?: number }) {
  const n = name || '?'
  return <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: CLOTHS[hash(n) % CLOTHS.length] }}><Text allowFontScaling={false} style={{ fontFamily: F.display, color: '#fff', fontSize: size * 0.42 }}>{[...n][0].toUpperCase()}</Text></View>
}
export function Bar({ percent, label }: { percent: number; label: string }) {
  const p = Math.max(0, Math.min(100, percent))
  return <View role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} style={{ height: 7, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}><LinearGradient colors={[C.indigo, C.purple, C.pink]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: '100%', width: `${p}%`, borderRadius: 9 }} /></View>
}

/* ---------- Toast ---------- */
export function ToastHost() {
  const { message, kind } = useToast()
  const insets = useSafeAreaInsets()
  const [show] = useState(() => new Animated.Value(0))
  const [last, setLast] = useState(message)
  if (message && message !== last) setLast(message)
  useEffect(() => { Animated.timing(show, { toValue: message ? 1 : 0, duration: 180, useNativeDriver: true }).start() }, [message, show])
  return (
    <Animated.View role="status" aria-live="polite" style={[S.toast, { top: insets.top + 66, opacity: show, pointerEvents: 'none', transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }]}>
      <Ionicons name={kind === 'good' ? 'checkmark-circle' : 'alert-circle'} size={20} color={kind === 'good' ? C.green : C.red} /><T style={{ flexShrink: 1, fontSize: 15 }}>{last}</T>
    </Animated.View>
  )
}

export const S = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line },
  panel: { padding: 18, borderRadius: 16, backgroundColor: 'rgba(26,26,46,0.92)' },
  btn: { minHeight: 48, paddingHorizontal: 18, borderRadius: 11, borderWidth: 1, borderColor: C.lineStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' },
  btnSmall: { minHeight: 38, paddingHorizontal: 13 },
  input: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 11, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.fill, color: C.text, fontFamily: F.body, fontSize: 16 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: C.lineStrong, justifyContent: 'center' },
  chipOn: { backgroundColor: 'rgba(99,102,241,0.3)', borderColor: C.indigoSoft },
  badge: { position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: '#DB2777', alignItems: 'center', justifyContent: 'center' },
  cover: { borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.07)' },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '90%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 11, backgroundColor: C.raised, borderWidth: 1, borderColor: C.lineStrong },
})

/** Choices sliding up from the bottom, in place of a drop-down menu. */
export function Sheet({ title, open, onClose, items }: { title: string; open: boolean; onClose: () => void; items: { label: string; on?: boolean; danger?: boolean; onPress: () => void }[] }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable aria-label="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(5,4,14,0.7)' }} />
      <View style={{ backgroundColor: C.raised, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: insets.bottom + 14, maxHeight: '70%' }}>
        <T kind="h3" numberOfLines={2} style={{ marginBottom: 8 }}>{title}</T>
        <ScrollView>{items.map((i, n) => (
          <Pressable key={n} role="button" aria-selected={i.on} onPress={() => { onClose(); i.onPress() }} style={({ pressed }) => [S.row, { minHeight: 50, opacity: pressed ? 0.6 : 1 }]}>
            <T style={{ flex: 1, color: i.danger ? C.red : C.text, fontFamily: i.on ? F.bold : F.body }}>{i.label}</T>{i.on && <Ionicons name="checkmark" size={21} color={C.purpleSoft} />}
          </Pressable>
        ))}</ScrollView>
      </View>
    </Modal>
  )
}

export const Failed = ({ onRetry }: { onRetry: () => void }) => <Empty title="This did not load" action={<Button onPress={onRetry}>Try again</Button>}>Check your connection, then try again.</Empty>
export const Problem = ({ children }: { children: string }) => children ? <View role="alert" style={{ backgroundColor: 'rgba(248,113,113,0.14)', borderRadius: 11, padding: 14, marginBottom: 18 }}><T style={{ color: '#FCA5A5' }}>{children}</T></View> : null
