import { memo } from 'react'
import { StyleSheet, type ColorValue, type StyleProp, type ViewStyle } from 'react-native'

import {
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
  if (!isLiquidGlassSupported || !NativeGlassView) return null

  return (
    <NativeGlassView
      effect={effect}
      glassTintColor={tintColor}
      cornerRadius={cornerRadius}
      interactive={interactive}
      style={[StyleSheet.absoluteFill, style]}
    />
  )
})
