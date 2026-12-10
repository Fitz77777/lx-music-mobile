import { memo } from 'react'
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/** 静态骨架块：不做 shimmer，Android 上几乎没有额外绘制成本 */
export const SkeletonBlock = memo(({
  style,
  radius = 8,
}: {
  style?: StyleProp<ViewStyle>
  radius?: number
}) => {
  const { colors } = useIOSTheme()
  return <View style={[{ backgroundColor: colors.tertiaryFill, borderRadius: radius }, style]} />
})

/** 歌曲行骨架：高度与歌曲行一致，避免数据回来时页面跳动 */
export const SkeletonSongRow = memo(({
  showCover = true,
  carded = false,
}: {
  showCover?: boolean
  carded?: boolean
}) => (
  <View style={{
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: carded ? 8 : 16,
    marginHorizontal: carded ? 12 : 0,
  }}>
      <SkeletonBlock style={{ width: showCover ? 38 : 22, height: showCover ? 38 : 14 }} radius={showCover ? 10 : 7} />
      <View style={{ flex: 1, marginLeft: showCover ? 12 : 10 }}>
        <SkeletonBlock style={{ width: '55%', height: 13 }} radius={6} />
        <SkeletonBlock style={{ width: '72%', height: 10, marginTop: 7 }} radius={5} />
      </View>
    <SkeletonBlock style={{ width: 30, height: 10 }} radius={5} />
  </View>
))

/** 歌单/专辑网格卡骨架：封面正方形 + 两行标题 + 一行说明 */
export const SkeletonGridCard = memo(({
  width,
  radius = 22,
}: {
  width: DimensionValue
  radius?: number
}) => (
  <View style={{ width, marginBottom: 16 }}>
    <SkeletonBlock style={{ width: '100%', aspectRatio: 1 }} radius={radius} />
    <SkeletonBlock style={{ width: '85%', height: 14, marginTop: 10 }} radius={6} />
    <SkeletonBlock style={{ width: '60%', height: 14, marginTop: 4 }} radius={6} />
    <SkeletonBlock style={{ width: '38%', height: 10, marginTop: 6 }} radius={5} />
  </View>
))
