import { memo, useId } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'

import Image from '@/components/common/Image'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/** 原型里的 6 组封面渐变（亮色），按索引循环取用 */
export const COVER_PALETTE: ReadonlyArray<readonly [string, string]> = [
  ['#F6C9C3', '#FBE4DF'],
  ['#BFE8DF', '#E4F7F3'],
  ['#C8CDF0', '#E7E9F9'],
  ['#F1E0A4', '#FBF3D8'],
  ['#C6E5F5', '#E8F4FB'],
  ['#E3C7EA', '#F5E6F8'],
]

export const coverPalette = (seed: number | string = 0) => {
  const index = typeof seed == 'number'
    ? Math.abs(Math.round(seed))
    : Array.from(seed).reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return COVER_PALETTE[index % COVER_PALETTE.length]
}

export interface CoverArtProps {
  /** 图片地址；为空时绘制渐变占位封面 */
  url?: string
  seed?: number | string
  size?: number
  width?: number
  height?: number
  radius?: number
  style?: StyleProp<ViewStyle>
  children?: React.ReactNode
  /** 深色模式下的亮度压暗，默认开启 */
  dimInDark?: boolean
  nativeID?: string
}

/**
 * iOS 26 封面：渐变占位 + 右上角镜面高光 + 边缘描边。
 * 有图片时图片铺满，并叠加一层很淡的高光，保持和占位封面一致的质感。
 */
export default memo(({
  url,
  seed = 0,
  size,
  width,
  height,
  radius = 20,
  style,
  children,
  dimInDark = true,
  nativeID,
}: CoverArtProps) => {
  const { colors, isDark } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const [c1, c2] = coverPalette(seed)
  const w = width ?? size ?? 0
  const h = height ?? size ?? 0
  const dim = isDark && dimInDark ? 0.84 : 1

  return (
    <View style={[{
      width: w || undefined,
      height: h || undefined,
      borderRadius: radius,
      overflow: 'hidden',
      backgroundColor: c2,
    }, style]}>
      {
        url
          ? <Image url={url} nativeID={nativeID} style={{ width: '100%', height: '100%' }} />
          : (
              <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
                <Defs>
                  <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor={c1} stopOpacity={dim} />
                    <Stop offset="1" stopColor={c2} stopOpacity={dim} />
                  </LinearGradient>
                  <RadialGradient id={`${id}-sp`} cx="0.72" cy="0.18" r="0.55">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isDark ? 0.22 : 0.6} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-bg)`} />
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-sp)`} />
              </Svg>
            )
      }
      {children}
      <View pointerEvents="none" style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        borderRadius: radius,
        borderWidth: 1,
        borderColor: colors.coverRing,
      }} />
    </View>
  )
})
