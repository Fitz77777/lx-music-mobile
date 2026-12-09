import { memo } from 'react'
import { StyleSheet, View } from 'react-native'

interface GlassBlurProps {
  radius?: number
  /** 兼容旧调用（Android 不再创建模糊层） */
  amount?: number
  /** 兼容旧调用 */
  android?: boolean
  /** Android 的半透明磨砂着色；不传则不渲染任何东西 */
  tint?: string
  /** 兼容旧调用 */
  material?: 'thin' | 'chrome'
}

/**
 * Android 磨砂层。
 *
 * Android 上的原生 BlurView 是离屏截图实现，开销明显高于 iOS；而现有
 * GlassSurface 都会在模糊层上再盖一层不透明 tint，模糊实际上完全不可见。
 * 这里只保留 tint，直接去掉 BlurView，视觉不变但省掉整层 GPU 开销。
 *
 * iOS 走同名的 GlassBlur.ios.tsx，继续使用原生 UIVisualEffectView。
 */
export default memo(({ radius = 22, tint }: GlassBlurProps) => {
  if (!tint) return null
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden', backgroundColor: tint }]}
    />
  )
})
