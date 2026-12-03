import { memo } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { BlurView } from '@react-native-community/blur'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/**
 * 真正的背景模糊层（仅 iOS）。
 *
 * RN 自带视图没有毛玻璃能力，之前液态玻璃只能用半透明白色模拟，观感偏平。
 * iOS 上改用原生 UIVisualEffectView（UIVisualEffectView + ultraThinMaterial），
 * 让标签栏、迷你播放器与玻璃卡片真正折射底层内容；Android 继续保持半透明模拟。
 */
export default memo(({ radius = 22 }: { radius?: number }) => {
  const { isDark, colors } = useIOSTheme()
  if (Platform.OS != 'ios') return null

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
    >
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType={isDark ? 'ultraThinMaterialDark' : 'ultraThinMaterialLight'}
        blurAmount={22}
        reducedTransparencyFallbackColor={colors.glassStrong}
      />
    </View>
  )
})
