import { memo, useEffect, useRef } from 'react'
import { Animated, Easing, Image as RNImage, StyleSheet, View } from 'react-native'

import { usePlayerMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

/**
 * 播放页环境背景：直接从当前歌曲封面取色。
 *
 * 封面放大 + 强高斯模糊，再叠一层页面底色把画面压成柔和的取色背景；
 * 换歌时淡入，播放时做极慢的呼吸缩放。不用固定音源色，封面是什么颜色，
 * 背景就是什么颜色。
 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const { colors, isDark, solidBackground } = useIOSTheme()
  const fade = useRef(new Animated.Value(0)).current
  const breath = useRef(new Animated.Value(0)).current

  useEffect(() => {
    fade.setValue(0)
    Animated.timing(fade, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [musicInfo.pic, fade])

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: 11000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0, duration: 11000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    loop.start()
    return () => { loop.stop() }
  }, [breath])

  if (solidBackground) {
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? '#000000' : '#FFFFFF' }]}
      />
    )
  }

  return (
    // 模糊封面会向四周溢出 70/110pt，必须裁掉，否则播放页上滑/下拉时
    // 页面边界外会露出一条未压白的彩色色带（看起来像多了一层页面）
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, overflow: 'hidden' }]}>
      {musicInfo.pic
        ? (
            <Animated.View style={{
              position: 'absolute',
              left: -70,
              top: -110,
              right: -70,
              bottom: -110,
              opacity: fade,
              transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1.04, 1.12] }) }],
            }}>
              <RNImage
                source={{ uri: musicInfo.pic }}
                blurRadius={85}
                resizeMode="cover"
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )
        : null}
      {/* 压成柔和 pastel，保证浅色/深色文字都能读 */}
      <View style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: isDark ? colors.background : '#FFFFFF',
        opacity: isDark ? 0.58 : 0.55,
      }} />
      <View style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.glassThin,
        opacity: 0.35,
      }} />
    </View>
  )
})
