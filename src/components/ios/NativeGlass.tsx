import { memo, useState } from 'react'
import { StyleSheet, Text, View, type ColorValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'

import {
  glassDebugInfo,
  isLiquidGlassSupported,
  NativeGlassView,
  type LiquidGlassEffect,
} from '@/utils/nativeModules/liquidGlass'

export interface NativeGlassProps {
  effect?: LiquidGlassEffect
  tintColor?: ColorValue
  cornerRadius?: number
  interactive?: boolean
  style?: StyleProp<ViewStyle>
}

/**
 * iOS 26 原生液态玻璃背景。
 * 只作为 absoluteFill 背景使用，不承载子元素；不支持时返回 null，
 * 由调用方继续使用现有纯色/仿玻璃 fallback。
 */
export default memo(({
  effect = 'regular',
  tintColor,
  cornerRadius,
  interactive = false,
  style,
}: NativeGlassProps) => {
  const [size, setSize] = useState('')

  if (!isLiquidGlassSupported || !NativeGlassView) return null

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    setSize(`${Math.round(width)}x${Math.round(height)}`)
  }

  return (
    <View
      pointerEvents="none"
      onLayout={handleLayout}
      style={[StyleSheet.absoluteFill, style]}
    >
      <NativeGlassView
        effect={effect}
        glassTintColor={tintColor}
        cornerRadius={cornerRadius}
        interactive={interactive}
        style={StyleSheet.absoluteFill}
      />
      <View style={{
        position: 'absolute',
        right: 2,
        bottom: 2,
        zIndex: 10,
        paddingHorizontal: 2,
        backgroundColor: '#FFFF00',
      }}>
        <Text style={{ fontSize: 7, lineHeight: 9, color: '#000000' }}>
          {`G1V1 ${size}\nb${glassDebugInfo.build} P${glassDebugInfo.platform} D${glassDebugInfo.designCompatibility ? 1 : 0}`}
        </Text>
      </View>
    </View>
  )
})
