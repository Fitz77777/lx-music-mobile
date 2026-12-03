import { memo, useEffect, useId, useRef } from 'react'
import { Animated, Easing, Image as RNImage, StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'

import { usePlayMusicInfo, usePlayerMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { getSourceColor } from '@/components/ios/sourceColor'

const BLOB_SIZE = 360

/**
 * 播放页环境背景（原型 5.2）：
 * - 当前封面放大 + 高斯模糊铺满
 * - 两团音源品牌色氛围光球慢速呼吸漂移
 * - 页面底色蒙版保证文字可读
 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const { colors, isDark } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const source = (playMusicInfo.musicInfo as LX.Music.MusicInfo | null | undefined)?.source ?? ''
  const sourceColor = getSourceColor(source)

  const breath1 = useRef(new Animated.Value(0)).current
  const breath2 = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const loop1 = Animated.loop(Animated.sequence([
      Animated.timing(breath1, { toValue: 1, duration: 7200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(breath1, { toValue: 0, duration: 7200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    const loop2 = Animated.loop(Animated.sequence([
      Animated.timing(breath2, { toValue: 1, duration: 9600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(breath2, { toValue: 0, duration: 9600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    loop1.start()
    loop2.start()
    return () => {
      loop1.stop()
      loop2.stop()
    }
  }, [breath1, breath2])

  const blobStyle = (value: Animated.Value, left: number, top: number) => ({
    position: 'absolute' as const,
    left,
    top,
    width: BLOB_SIZE,
    height: BLOB_SIZE,
    opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.14, 0.28] }),
    transform: [
      { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }) },
    ],
  })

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
        opacity: isDark ? 0.82 : 0.86,
      }} />
      <View style={{
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.glassThin,
      }} />
      <Animated.View style={blobStyle(breath1, -90, -40)}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`${id}-a`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={sourceColor} stopOpacity={0.85} />
              <Stop offset="0.55" stopColor={sourceColor} stopOpacity={0.28} />
              <Stop offset="1" stopColor={sourceColor} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id}-a)`} />
        </Svg>
      </Animated.View>
      <Animated.View style={blobStyle(breath2, 150, 300)}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`${id}-b`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={colors.accentSoft} stopOpacity={0.9} />
              <Stop offset="0.55" stopColor={colors.systemPurple} stopOpacity={0.25} />
              <Stop offset="1" stopColor={colors.systemPurple} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id}-b)`} />
        </Svg>
      </Animated.View>
    </View>
  )
})
