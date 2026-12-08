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
  topCornersOnly?: boolean
  interactive?: boolean
  style?: StyleProp<ViewStyle>
}

/**
 * iOS 26 原生液态玻璃背景。
 * 只作为 absoluteFill 背景使用，不承载子元素；不支持时返回 null，
 * 由调用方继续使用现有纯色/仿玻璃 fallback。
 *
 * 注意：UIGlassEffect 必须挂在 UIGlassContainerEffect 里才会出材质，
 * 且父视图不能裁剪、圆角必须钳制到短边一半（都在原生侧处理）。
 */
export default memo(({
  effect = 'regular',
  tintColor,
  cornerRadius,
  topCornersOnly = false,
  interactive = false,
  style,
}: NativeGlassProps) => {
  if (!isLiquidGlassSupported || !NativeGlassView) return null

  return (
    <NativeGlassView
      pointerEvents="none"
      effect={effect}
      glassTintColor={tintColor}
      cornerRadius={cornerRadius}
      topCornersOnly={topCornersOnly}
      interactive={interactive}
      style={[StyleSheet.absoluteFill, style]}
    />
  )
})
