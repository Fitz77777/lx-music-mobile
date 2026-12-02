import { memo, useId } from 'react'
import { ImageBackground, StyleSheet, View, type ImageSourcePropType } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { withAlpha } from '@/theme/ios/tokens'

/** 把主题里的背景图路径规整成 RN 能识别的 source */
const normalizeSource = (source: unknown): ImageSourcePropType => {
  // 自定义主题里的 bg-image 是文件路径字符串，内置主题是 require 的图片
  if (typeof source != 'string') return source as ImageSourcePropType
  if (/^(https?:|file:|data:|content:)/.test(source)) return { uri: source }
  return { uri: `file://${source}` }
}

/**
 * iOS 26 环境背景：160° 舞台渐变 + 两团柔和的强调色光晕。
 * 页面画布是半透明的，这层渐变会从所有玻璃表面与页面背后透出来，
 * 形成 Liquid Glass 需要的「有内容可折射」的环境光。
 *
 * 如果用户设置了主题背景图，则背景图覆盖在舞台渐变之上，并加一层底色蒙版。
 */
export default memo(() => {
  const { backdrop, isDark, colors } = useIOSTheme()
  const id = useId().replace(/:/g, '')

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.stageA }]} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}-stage`} x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor={colors.stageA} />
            <Stop offset="1" stopColor={colors.stageB} />
          </LinearGradient>
          <RadialGradient id={`${id}-warm`} cx="0.82" cy="0.06" r="0.62">
            <Stop offset="0" stopColor={isDark ? '#3A1820' : '#FFD9CC'} stopOpacity={isDark ? 0.55 : 0.75} />
            <Stop offset="1" stopColor={colors.stageB} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`${id}-cool`} cx="0.08" cy="0.4" r="0.6">
            <Stop offset="0" stopColor={isDark ? '#101C34' : '#D7E1FF'} stopOpacity={isDark ? 0.55 : 0.7} />
            <Stop offset="1" stopColor={colors.stageA} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-stage)`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-warm)`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-cool)`} />
        <Circle cx="72%" cy="-6%" r="42%" fill={`url(#${id}-warm)`} opacity={0.55} />
      </Svg>
      {
        backdrop
          ? (
              <ImageBackground
                source={normalizeSource(backdrop)}
                resizeMode="cover"
                style={StyleSheet.absoluteFill}
              >
                <View style={{ flex: 1, backgroundColor: withAlpha(colors.groupedBackground, isDark ? 0.72 : 0.66) }} />
              </ImageBackground>
            )
          : null
      }
    </View>
  )
})
