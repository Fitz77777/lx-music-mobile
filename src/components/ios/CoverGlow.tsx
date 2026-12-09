import { memo, useId } from 'react'
import { ImageBackground, Platform, StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { coverPalette } from './CoverArt'

export interface CoverGlowProps {
  uri?: string
  /** 没有封面图时（本地歌单）用种子色板铺底 */
  seed?: number | string
  /** 光晕总高度（含状态栏） */
  height: number
}

/**
 * 歌单详情顶部取色背景：直接使用封面本身做高斯模糊，
 * 柔和地铺在状态栏与头部后面，再由上而下渐隐到页面底色。
 *
 * 放在列表外层（而不是 ListHeader 里），避免被 FlatList 的裁剪边界截断，
 * 这样状态栏区域也是封面取色，滚动时顶部始终保持氛围。
 */
export default memo(({ uri, seed = 0, height }: CoverGlowProps) => {
  const { colors, isDark } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const [c1, c2] = coverPalette(seed)

  return (
    <View pointerEvents="none" style={[styles.container, { height }]}>
      {uri
        ? (
            <ImageBackground
              source={{ uri }}
              resizeMode="cover"
              blurRadius={Platform.OS == 'ios' ? 70 : 0}
              resizeMethod="resize"
              style={StyleSheet.absoluteFill}
            >
              <View style={{
                flex: 1,
                backgroundColor: colors.solidBackground,
                opacity: Platform.OS == 'android' ? (isDark ? 0.62 : 0.5) : (isDark ? 0.28 : 0.18),
              }} />
            </ImageBackground>
          )
        : (
            <Svg style={[StyleSheet.absoluteFill, { opacity: 0.7 }]} width="100%" height="100%">
              <Defs>
                <LinearGradient id={`${id}-seed`} x1="0" y1="0" x2="0.8" y2="1">
                  <Stop offset="0" stopColor={c1} />
                  <Stop offset="1" stopColor={c2} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-seed)`} />
            </Svg>
          )}
      {/* 由上而下淡化：顶部保留封面颜色，底部完全融入页面画布 */}
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.solidBackground} stopOpacity={0.08} />
            <Stop offset="0.45" stopColor={colors.solidBackground} stopOpacity={0.18} />
            <Stop offset="0.78" stopColor={colors.solidBackground} stopOpacity={0.72} />
            <Stop offset="1" stopColor={colors.solidBackground} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-fade)`} />
      </Svg>
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
  },
})
