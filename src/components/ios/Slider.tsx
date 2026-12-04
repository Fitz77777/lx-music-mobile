import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

export interface IOSSliderProps {
  value: number
  minimumValue?: number
  maximumValue?: number
  step?: number
  disabled?: boolean
  onSlidingStart?: () => void
  onSlidingComplete?: (value: number) => void
  onValueChange?: (value: number) => void
}

const THUMB_SIZE = 26
const TRACK_HEIGHT = 6
const HEIGHT = 40

/**
 * iOS 26 滑杆：6pt 灰色轨道 + 已选中部分强调色 + 26pt 白色滑块。
 * 自绘以避免 Android 原生滑块（细轨道、小滑块）与原型不一致。
 */
export default memo(({
  value,
  minimumValue = 0,
  maximumValue = 1,
  step,
  disabled = false,
  onSlidingStart,
  onSlidingComplete,
  onValueChange,
}: IOSSliderProps) => {
  const { colors, accent } = useIOSTheme()
  const [width, setWidth] = useState(0)
  const propsRef = useRef({ minimumValue, maximumValue, step, onSlidingStart, onSlidingComplete, onValueChange })
  propsRef.current = { minimumValue, maximumValue, step, onSlidingStart, onSlidingComplete, onValueChange }

  const range = Math.max(0, maximumValue - minimumValue)
  const ratio = range > 0 ? Math.min(1, Math.max(0, (value - minimumValue) / range)) : 0
  const available = Math.max(0, width - THUMB_SIZE)

  const valueFromX = useCallback((x: number) => {
    const { minimumValue: min, maximumValue: max, step: stepValue } = propsRef.current
    if (available <= 0) return min
    const nextRatio = Math.min(1, Math.max(0, (x - THUMB_SIZE / 2) / available))
    let next = min + nextRatio * Math.max(0, max - min)
    if (stepValue && stepValue > 0) next = Math.round((next - min) / stepValue) * stepValue + min
    return Math.min(max, Math.max(min, next))
  }, [available])

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled,
    onMoveShouldSetPanResponder: () => !disabled,
    onPanResponderGrant: e => {
      propsRef.current.onSlidingStart?.()
      const next = valueFromX(e.nativeEvent.locationX)
      propsRef.current.onValueChange?.(next)
    },
    onPanResponderMove: e => {
      propsRef.current.onValueChange?.(valueFromX(e.nativeEvent.locationX))
    },
    onPanResponderRelease: e => {
      propsRef.current.onSlidingComplete?.(valueFromX(e.nativeEvent.locationX))
    },
    onPanResponderTerminate: e => {
      propsRef.current.onSlidingComplete?.(valueFromX(e.nativeEvent.locationX))
    },
  }), [disabled, valueFromX])

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width)
  }, [])

  const fillWidth = ratio * available

  return (
    <View
      {...panResponder.panHandlers}
      onLayout={onLayout}
      style={[styles.container, { opacity: disabled ? 0.45 : 1 }]}
    >
      <View style={[styles.track, { backgroundColor: colors.tertiaryFill }]} />
      {fillWidth > 0
        ? (
            <View style={[styles.fill, { left: THUMB_SIZE / 2, width: fillWidth, backgroundColor: accent }]} />
          )
        : null}
      <View style={[styles.thumb, {
        left: ratio * available,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000000',
        borderColor: colors.rowSeparator,
      }]}
      />
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    height: HEIGHT,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: THUMB_SIZE / 2,
    right: THUMB_SIZE / 2,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  fill: {
    position: 'absolute',
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
})
