import { memo } from 'react'
import { StyleSheet, type ColorValue, type StyleProp, type ViewStyle } from 'react-native'

import {
  isLiquidGlassSupported,
  NativeGlassView,
  type LiquidGlassEffect,
} from '@/utils/nativeModules/liquidGlass'

export interface NativeGlassProps {
  effect?: LiquidGlassEffect
  debugInfo?: boolean
  debugBackdrop?: boolean
  debugBlurEffect?: boolean
  tintColor?: ColorValue
  cornerRadius?: number
  interactive?: boolean
  style?: StyleProp<ViewStyle>
}

/**
 * iOS 26 原生液态玻璃背景。
 * 只作为 absoluteFill 背景使用，不承载子元素；不支持时返回 null，
 * 由调用方继续使用现有纯色/仿玻璃 fallback。
 *
 * 注意：UIGlassEffect 必须挂在 UIGlassContainerEffect 里才会出材质，
 * 而且它的父视图不能裁剪（overflow: hidden / borderRadius 遮罩会让效果失效），
 * 圆角要交给原生 effect view 自己处理。
 */
export default memo(({
  effect = 'regular',
  tintColor,
  cornerRadius,
  interactive = false,
  debugBackdrop = false,
  debugBlurEffect = false,
  style,
}: NativeGlassProps) => {
  if (!isLiquidGlassSupported || !NativeGlassView) return null

  return (
    <NativeGlassView
      pointerEvents="none"
      debugInfo
      effect={effect}
      debugBackdrop={debugBackdrop}
      debugBlurEffect={debugBlurEffect}
      glassTintColor={tintColor}
      cornerRadius={cornerRadius}
      interactive={interactive}
      style={[StyleSheet.absoluteFill, style]}
    />
  )
})
