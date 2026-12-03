import { memo, useEffect, useId, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'

import { usePlayMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

const BLOB_SIZE = 520

/** 原型 .player-bg 的音源氛围色（pb1 / pb2） */
const PLAY_PALETTE: Record<string, readonly [string, string]> = {
  wy: ['#FFAA9F', '#FFDCD2'],
  tx: ['#96EBC3', '#DCFAEB'],
  qq: ['#96EBC3', '#DCFAEB'],
  kg: ['#AAC8FF', '#E1EBFF'],
  kw: ['#FFD2A0', '#FFF0DC'],
  mg: ['#FFB4BE', '#FFE1E5'],
  all: ['#D9C7FF', '#EFE7FF'],
}

/**
 * 播放页环境背景（原型 .player-bg）：
 * 两块音源品牌色的柔和径向光晕，慢速呼吸漂移，底部由播放器渐变接管。
 * 不再铺封面模糊图，观感更接近原型的干净氛围色。
 */
export default memo(() => {
  const playMusicInfo = usePlayMusicInfo()
  const { colors, isDark } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const source = (playMusicInfo.musicInfo as LX.Music.MusicInfo | null | undefined)?.source ?? ''
  const [c1, c2] = PLAY_PALETTE[source] ?? PLAY_PALETTE.all

  const drift1 = useRef(new Animated.Value(0)).current
  const drift2 = useRef(new Animated.Value(0)).current
  const colorFade = useRef(new Animated.Value(1)).current

  // 切换音源时让新的品牌色氛围淡入，避免颜色硬切
  useEffect(() => {
    colorFade.setValue(0)
    Animated.timing(colorFade, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [source, colorFade])

  useEffect(() => {
    const loop1 = Animated.loop(Animated.sequence([
      Animated.timing(drift1, { toValue: 1, duration: 7600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift1, { toValue: 0, duration: 7600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    const loop2 = Animated.loop(Animated.sequence([
      Animated.timing(drift2, { toValue: 1, duration: 10200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift2, { toValue: 0, duration: 10200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    loop1.start()
    loop2.start()
    return () => {
      loop1.stop()
      loop2.stop()
    }
  }, [drift1, drift2])

  const opacity = isDark ? 0.36 : 0.9

  const blob = (value: Animated.Value, left: number, top: number) => ({
    position: 'absolute' as const,
    left,
    top,
    width: BLOB_SIZE,
    height: BLOB_SIZE,
    opacity: Animated.multiply(value.interpolate({ inputRange: [0, 1], outputRange: [opacity * 0.82, opacity] }), colorFade),
    transform: [
      { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) },
      { translateX: value.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }) },
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) },
    ],
  })

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
      <Animated.View style={blob(drift1, -130, -110)}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`${id}-a`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={c1} stopOpacity={1} />
              <Stop offset="0.55" stopColor={c1} stopOpacity={0.45} />
              <Stop offset="1" stopColor={c1} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id}-a)`} />
        </Svg>
      </Animated.View>
      <Animated.View style={blob(drift2, 50, 260)}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`${id}-b`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={c2} stopOpacity={1} />
              <Stop offset="0.55" stopColor={c2} stopOpacity={0.5} />
              <Stop offset="1" stopColor={c2} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id}-b)`} />
        </Svg>
      </Animated.View>
    </View>
  )
})
