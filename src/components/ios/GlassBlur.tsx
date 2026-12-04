import { memo } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { BlurView } from '@react-native-community/blur'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

interface GlassBlurProps {
  radius?: number
  /** 模糊强度，默认 22 */
  amount?: number
  /** Android 上是否启用原生模糊（较耗性能，只给悬浮层用） */
  android?: boolean
  /** Android 模糊层上方的着色（Android 的模糊会盖住父级底色，需要单独补一层） */
  tint?: string
  /** iOS 材质：thin = 普通玻璃；chrome = 系统导航栏材质（更实、颜色更稳定） */
  material?: 'thin' | 'chrome'
}

/**
 * 真正的背景模糊层（iOS / Android）。
 *
 * iOS 用原生 UIVisualEffectView；Android 用 eightbitlab 的 BlurView。
 * Android 的模糊是离屏截图实现：模糊结果会盖住父容器的底色，所以着色要
 * 单独画在模糊层之上；开销也明显高于 iOS，默认关闭，只给标签栏、迷你播放器
 * 等少量悬浮层单独开启。
 */
export default memo(({ radius = 22, amount = 22, android = false, tint, material = 'thin' }: GlassBlurProps) => {
  const { isDark, colors } = useIOSTheme()
  if (Platform.OS == 'ios') {
    const blurType = material == 'chrome'
      ? (isDark ? 'chromeMaterialDark' : 'chromeMaterialLight')
      : (isDark ? 'ultraThinMaterialDark' : 'ultraThinMaterialLight')
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
      >
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType={blurType}
          blurAmount={amount}
          reducedTransparencyFallbackColor={colors.glassStrong}
        />
      </View>
    )
  }

  if (Platform.OS != 'android' || !android) return null

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
    >
      <BlurView
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        blurType={isDark ? 'dark' : 'light'}
        blurRadius={Math.min(20, Math.round(amount * 0.7))}
        downsampleFactor={8}
        // 让模糊层自身透明，颜色由上面的 tint 决定
        overlayColor="rgba(0,0,0,0)"
        autoUpdate
      />
      {tint
        ? <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
        : null}
    </View>
  )
})
