import { memo } from 'react'
import { Image as RNImage, StyleSheet, View } from 'react-native'

import { usePlayerMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/**
 * 播放页环境背景（原型 .player-bg）：把当前封面放大、高斯模糊后铺满，
 * 再叠一层页面底色，得到柔和的环境取色。Android / iOS 都用原生 blurRadius 实现。
 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const { colors, isDark } = useIOSTheme()

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {musicInfo.pic
        ? (
            <RNImage
              source={{ uri: musicInfo.pic }}
              blurRadius={60}
              style={{
                position: 'absolute',
                left: -60,
                top: -100,
                right: -60,
                bottom: -100,
              }}
              resizeMode="cover"
            />
          )
        : null}
      <View style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.canvas,
        opacity: isDark ? 0.72 : 0.78,
      }} />
      <View style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.glassThin,
      }} />
    </View>
  )
})
