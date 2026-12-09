import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { BlurView } from '@react-native-community/blur'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

interface GlassBlurProps {
  radius?: number
  /** 模糊强度，默认 22 */
  amount?: number
  /** 兼容旧调用：Android 由 GlassBlur.android 处理，这里忽略 */
  android?: boolean
  /** 兼容旧调用：Android 由 GlassBlur.android 处理，这里忽略 */
  tint?: string
  /** iOS 材质：thin = 普通玻璃；chrome = 系统导航栏材质（更实、颜色更稳定） */
  material?: 'thin' | 'chrome'
}

/**
 * iOS 背景模糊层：原生 UIVisualEffectView。
 */
export default memo(({ radius = 22, amount = 22, material = 'thin' }: GlassBlurProps) => {
  const { isDark, colors } = useIOSTheme()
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
})
