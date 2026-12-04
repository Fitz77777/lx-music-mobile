import { memo, useEffect, useId, useMemo, useRef, useState } from 'react'
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { IOS_ACCENTS } from '@/theme/accents'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from './Text'

interface HSV { h: number, s: number, v: number }

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

const parseColor = (value: string): [number, number, number] | null => {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (hex) {
    const raw = hex[1].length == 3
      ? hex[1].split('').map(c => c + c).join('')
      : hex[1]
    return [
      parseInt(raw.slice(0, 2), 16),
      parseInt(raw.slice(2, 4), 16),
      parseInt(raw.slice(4, 6), 16),
    ]
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(value.trim())
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
  return null
}

const toHex = (r: number, g: number, b: number) => {
  const part = (value: number) => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase()
}

const normalizeHex = (value: string) => {
  const rgb = parseColor(value)
  return rgb ? toHex(rgb[0], rgb[1], rgb[2]) : value.toUpperCase()
}

const rgbToHsv = ([r, g, b]: [number, number, number]): HSV => {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const delta = max - min
  let h = 0
  if (delta > 0) {
    if (max == rr) h = ((gg - bb) / delta) % 6
    else if (max == gg) h = (bb - rr) / delta + 2
    else h = (rr - gg) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max == 0 ? 0 : delta / max, v: max }
}

const hsvToRgb = ({ h, s, v }: HSV): [number, number, number] => {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

const hsvToHex = (hsv: HSV) => {
  const [r, g, b] = hsvToRgb(hsv)
  return toHex(r, g, b)
}

const HUE_STOPS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#007AFF', '#AF52DE', '#FF2D55', '#FF3B30']

export interface ColorPickerProps {
  value: string
  onChange: (hex: string) => void
}

/**
 * 强调色取色盘：饱和度/明度方块 + 色相滑条 + iOS 常见色。
 * 拖动时通过 requestAnimationFrame 节流，避免每一帧都重建整棵主题。
 */
export default memo(({ value, onChange }: ColorPickerProps) => {
  const { colors, hairline } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const initial = parseColor(value)
  const [hsv, setHsv] = useState<HSV>(() => initial ? rgbToHsv(initial) : { h: 0, s: 0.8, v: 0.9 })
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [hueWidth, setHueWidth] = useState(0)
  const stateRef = useRef(hsv)
  const sizeRef = useRef(size)
  const hueWidthRef = useRef(hueWidth)
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef<string | null>(null)
  stateRef.current = hsv
  sizeRef.current = size
  hueWidthRef.current = hueWidth

  useEffect(() => {
    const rgb = parseColor(value)
    if (!rgb) return
    const next = normalizeHex(value)
    setHsv(prev => hsvToHex(prev) == next ? prev : rgbToHsv(rgb))
  }, [value])

  useEffect(() => () => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
  }, [])

  const emit = (next: HSV) => {
    pendingRef.current = hsvToHex(next)
    if (rafRef.current != null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      if (pendingRef.current) onChange(pendingRef.current)
    })
  }

  const update = (next: HSV) => {
    const safe = { h: ((next.h % 360) + 360) % 360, s: clamp(next.s), v: clamp(next.v) }
    setHsv(safe)
    emit(safe)
  }
  const updateRef = useRef(update)
  updateRef.current = update

  const svResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: e => {
      const { width, height } = sizeRef.current
      if (!width || !height) return
      updateRef.current({
        h: stateRef.current.h,
        s: e.nativeEvent.locationX / width,
        v: 1 - e.nativeEvent.locationY / height,
      })
    },
    onPanResponderMove: e => {
      const { width, height } = sizeRef.current
      if (!width || !height) return
      updateRef.current({
        h: stateRef.current.h,
        s: e.nativeEvent.locationX / width,
        v: 1 - e.nativeEvent.locationY / height,
      })
    },
  }), [])

  const hueResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: e => {
      const width = hueWidthRef.current
      if (!width) return
      updateRef.current({ h: clamp(e.nativeEvent.locationX / width) * 360, s: stateRef.current.s, v: stateRef.current.v })
    },
    onPanResponderMove: e => {
      const width = hueWidthRef.current
      if (!width) return
      updateRef.current({ h: clamp(e.nativeEvent.locationX / width) * 360, s: stateRef.current.s, v: stateRef.current.v })
    },
  }), [])

  const base = hsvToHex({ h: hsv.h, s: 1, v: 1 })
  const currentHex = hsvToHex(hsv)
  const onSvLayout = (e: LayoutChangeEvent) => {
    setSize({
      width: e.nativeEvent.layout.width,
      height: e.nativeEvent.layout.height,
    })
  }
  const onHueLayout = (e: LayoutChangeEvent) => { setHueWidth(e.nativeEvent.layout.width) }

  return (
    <View>
      <View
        {...svResponder.panHandlers}
        onLayout={onSvLayout}
        style={styles.sv}
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`${id}-sat`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
              <Stop offset="1" stopColor={base} stopOpacity={1} />
            </LinearGradient>
            <LinearGradient id={`${id}-val`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000000" stopOpacity={0} />
              <Stop offset="1" stopColor="#000000" stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-sat)`} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-val)`} />
        </Svg>
        <View pointerEvents="none" style={[styles.dot, styles.svDot, {
          left: hsv.s * size.width - 11,
          top: (1 - hsv.v) * size.height - 11,
          borderColor: '#FFFFFF',
        }]} />
      </View>

      <View
        {...hueResponder.panHandlers}
        onLayout={onHueLayout}
        style={styles.hue}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={`${id}-hue`} x1="0" y1="0" x2="1" y2="0">
              {HUE_STOPS.map((color, index) => (
                <Stop key={index} offset={index / (HUE_STOPS.length - 1)} stopColor={color} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" rx={9} fill={`url(#${id}-hue)`} />
        </Svg>
        <View pointerEvents="none" style={[styles.dot, styles.hueDot, {
          left: (hsv.h / 360) * hueWidth - 11,
          borderColor: '#FFFFFF',
        }]} />
      </View>

      <View style={styles.preview}>
        <View style={[styles.previewDot, { backgroundColor: currentHex, borderColor: colors.rowSeparator, borderWidth: hairline }]} />
        <IOSText variant="subheadline" color={colors.secondaryLabel}>{currentHex}</IOSText>
      </View>

      <View style={styles.presets}>
        {IOS_ACCENTS.map(item => {
          const selected = normalizeHex(item.color) == currentHex
          return (
            <View
              key={item.id}
              style={[styles.presetRing, {
                borderColor: selected ? currentHex : 'transparent',
                borderWidth: selected ? 2 : 0,
              }]}
            >
              <View
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onStartShouldSetResponder={() => true}
                onResponderRelease={() => { update(rgbToHsv(parseColor(item.color)!)) }}
                style={[styles.preset, { backgroundColor: item.color, borderColor: colors.rowSeparator }]}
              />
            </View>
          )
        })}
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  sv: {
    height: 176,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FF3B30',
  },
  hue: {
    height: 20,
    borderRadius: 10,
    marginTop: 16,
    overflow: 'hidden',
  },
  dot: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2.5,
    backgroundColor: 'transparent',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  svDot: {
    marginLeft: 0,
  },
  hueDot: {
    top: -1,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  previewDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 16,
    paddingBottom: 4,
  },
  presetRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preset: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
})
