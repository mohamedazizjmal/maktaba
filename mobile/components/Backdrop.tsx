import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useIsFocused } from 'expo-router/react-navigation'
import { C, F } from '../lib/theme'

// [letter, left %, size, seconds to rise, sideways drift]
const LETTERS: [string, number, number, number, number][] = [
  ['م', 6, 40, 46, 26], ['a', 20, 22, 58, -20], ['ك', 33, 32, 52, 24], ['ت', 47, 42, 49, -28],
  ['k', 58, 24, 64, 18], ['ب', 68, 34, 55, -20], ['m', 78, 20, 50, 24], ['ة', 87, 38, 60, -26], ['س', 26, 26, 57, 22],
]
// [colour, opacity, size against the longer side, path of x, path of y as parts of the screen, seconds]
const LAMPS: [string, number, number, [number, number], [number, number], number][] = [
  [C.indigo, 0.5, 1.15, [-0.9, -0.2], [-0.45, -0.2], 52],
  [C.purple, 0.45, 1.15, [0.1, -0.7], [0.6, 0.35], 64],
  [C.pink, 0.2, 0.8, [-0.6, 0.3], [0.35, 0.05], 76],
]

/** A value going 0 to 1 again and again. Its place comes from the clock, so every screen shows the same moment. */
function useCycle(seconds: number, offset: number, moving: boolean) {
  const [value] = useState(() => new Animated.Value(((Date.now() / 1000 + offset) % seconds) / seconds))
  useEffect(() => {
    if (!moving) return
    let live = true
    const run = () => {
      const start = ((Date.now() / 1000 + offset) % seconds) / seconds
      value.setValue(start)
      Animated.timing(value, { toValue: 1, duration: (1 - start) * seconds * 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false })
        .start(({ finished }) => { if (finished && live) run() })
    }
    run()
    return () => { live = false; value.stopAnimation() }
  }, [moving, offset, seconds, value])
  return value
}

function Lamp({ lamp: [color, opacity, scale, xs, ys, seconds], w, h, moving }: { lamp: (typeof LAMPS)[number]; w: number; h: number; moving: boolean }) {
  const t = useCycle(seconds, 0, moving)
  const size = Math.max(w, h) * scale
  const there = (path: [number, number], side: number) => t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [path[0], (path[0] + path[1]) / 2, path[1], (path[0] + path[1]) / 2, path[0]].map(p => p * side) })
  return <Animated.Image source={require('../assets/glow.png')} style={{ position: 'absolute', width: size, height: size, opacity, tintColor: color, transform: [{ translateX: there(xs, w) }, { translateY: there(ys, h) }] }} />
}

function Mote({ mote: [letter, left, size, seconds, drift], i, h, moving }: { mote: (typeof LETTERS)[number]; i: number; h: number; moving: boolean }) {
  const t = useCycle(seconds, i * 17, moving)
  return (
    <Animated.Text allowFontScaling={false} style={{
      position: 'absolute', left: `${left}%`, fontFamily: F.display, fontSize: size, color: '#C7CBFF',
      opacity: t.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.11, 0.11, 0] }),
      transform: [
        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [h, -80] }) },
        { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, drift] }) },
        { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '16deg'] }) },
      ],
    }}>{letter}</Animated.Text>
  )
}

/** The website's moving background. It rests when the screen is hidden or the phone asks for less motion. */
export default function Backdrop() {
  const { width: w, height: h } = useWindowDimensions()
  const focused = useIsFocused()
  const [calm, setCalm] = useState(false)
  const asked = useRef(false)
  useEffect(() => {
    if (!asked.current) { asked.current = true; AccessibilityInfo.isReduceMotionEnabled().then(setCalm).catch(() => {}) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setCalm)
    return () => sub.remove()
  }, [])
  const moving = focused && !calm
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: C.ground, pointerEvents: 'none' }]} aria-hidden importantForAccessibility="no-hide-descendants">
      {LAMPS.map(l => <Lamp key={l[0]} lamp={l} w={w} h={h} moving={moving} />)}
      {LETTERS.map((m, i) => <Mote key={m[0]} mote={m} i={i} h={h} moving={moving} />)}
    </View>
  )
}
