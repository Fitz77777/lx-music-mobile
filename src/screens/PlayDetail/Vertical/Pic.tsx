import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'

import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { useWindowSize } from '@/utils/hooks'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import { useIOSDismissPan } from '@/navigation/iosGestures'
import { HEADER_HEIGHT } from './components/Header'
import Image from '@/components/common/Image'
import { useStatusbarHeight } from '@/store/common/hook'
import commonState from '@/store/common/state'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'

/** 原型 .art-wrap 的左右内边距 */
const ART_WRAP_HORIZONTAL = 30
/** 封面圆角（原型 .art border-radius:18px） */
const ART_RADIUS = 34

/**
 * iOS 播放页封面（原型 .art-wrap / .art）：
 * 左右 34pt、圆角 18、大范围柔和阴影。
 * 在封面上下滑或右滑收起播放页。
 */
export default ({ componentId, onShowLyrics }: { componentId: string, onShowLyrics?: () => void }) => {
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const coverScale = useRef(new Animated.Value(1)).current
  const lyricLines = useLrcSet()
  const { line } = useLrcPlay()
  const currentLine = lyricLines[line]?.text ?? ''
  const nextLine = lyricLines[line + 1]?.text ?? ''
  const { width: winWidth, height: winHeight } = useWindowSize()
  const statusBarHeight = useStatusbarHeight()
  const panDismiss = useIOSDismissPan(componentId)
  const { colors } = useIOSTheme()
  const t = useI18n()

  const [animated, setAnimated] = useState(!!commonState.componentIds.playDetail)
  const [pic, setPic] = useState(musicInfo.pic)
  useEffect(() => {
    if (animated) setPic(musicInfo.pic)
  }, [musicInfo.pic, animated])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })

  // 暂停时封面弹簧微缩到 0.88（原型 5.2）
  useEffect(() => {
    Animated.spring(coverScale, {
      toValue: isPlay ? 1 : 0.88,
      useNativeDriver: true,
      damping: 18,
      stiffness: 220,
      mass: 0.9,
    }).start()
  }, [isPlay, coverScale])

  const size = useMemo(() => {
    return Math.min(
      winWidth - ART_WRAP_HORIZONTAL * 2,
      (winHeight - statusBarHeight - HEADER_HEIGHT) * 0.42,
      304,
    )
  }, [statusBarHeight, winHeight, winWidth])

  return (
    <View style={{ flexGrow: 1, flexShrink: 1, justifyContent: 'center', alignItems: 'center' }} {...panDismiss.panHandlers}>
      <Pressable
        onPress={onShowLyrics}
        style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}
      >
        <Animated.View style={{
          borderRadius: ART_RADIUS,
          backgroundColor: 'transparent',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: animated ? 12 : 0 },
          shadowOpacity: animated ? 0.18 : 0,
          shadowRadius: animated ? 24 : 0,
          transform: [{ scale: coverScale }],
        }}>
          <CoverArt
            url={pic ?? undefined}
            seed={musicInfo.name}
            size={size}
            radius={ART_RADIUS}
            nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic}
          >
            <Image
              url={pic ?? undefined}
              style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, opacity: 0 }}
            />
          </CoverArt>
        </Animated.View>
      </Pressable>
      <IOSText size={13} color={colors.tertiaryLabel} style={{ marginTop: 18 }}>
        {t('play_detail_tap_cover')}
      </IOSText>
      {currentLine
        ? (
            <View style={{ marginTop: 40, maxWidth: 330, alignItems: 'center', paddingHorizontal: 20 }}>
              <IOSText
                size={20}
                weight="700"
                align="center"
                numberOfLines={1}
                allowFontScaling={false}
                style={{ lineHeight: 26 }}
              >{currentLine}</IOSText>
              {nextLine
                ? (
                    <IOSText
                      size={15}
                      color={colors.secondaryLabel}
                      align="center"
                      numberOfLines={1}
                      allowFontScaling={false}
                      style={{ marginTop: 6, lineHeight: 20 }}
                    >{nextLine}</IOSText>
                  )
                : null}
            </View>
          )
        : null}
    </View>
  )
}
