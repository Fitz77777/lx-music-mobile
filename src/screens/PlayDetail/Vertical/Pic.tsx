import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'

import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { useWindowSize } from '@/utils/hooks'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import { HEADER_HEIGHT } from './components/Header'
import Image from '@/components/common/Image'
import { useStatusbarHeight } from '@/store/common/hook'
import commonState from '@/store/common/state'
import IOSText from '@/components/ios/Text'
import CoverArt from '@/components/ios/CoverArt'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'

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
  // 封面下方最多预览 5 行歌词：当前句 + 后面 4 句
  const previewLines = useMemo(() => {
    if (line < 0) return []
    return lyricLines.slice(line, line + 5).map(item => item.text).filter(Boolean)
  }, [line, lyricLines])
  const { width: winWidth, height: winHeight } = useWindowSize()
  const statusBarHeight = useStatusbarHeight()
  const { colors } = useIOSTheme()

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
    <View style={{ flexGrow: 1, flexShrink: 1, justifyContent: 'center', alignItems: 'center' }}>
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
      {previewLines.length
        ? (
            <View style={{ marginTop: 32, maxWidth: 340, alignItems: 'center', paddingHorizontal: 20 }}>
              {
                previewLines.map((text, index) => (
                  index == 0
                    ? (
                        <IOSText
                          key={`${line}_${index}`}
                          size={20}
                          weight="700"
                          align="center"
                          numberOfLines={1}
                          allowFontScaling={false}
                          style={{ lineHeight: 26 }}
                        >{text}</IOSText>
                      )
                    : (
                        <IOSText
                          key={`${line}_${index}`}
                          size={15}
                          color={colors.secondaryLabel}
                          align="center"
                          numberOfLines={1}
                          allowFontScaling={false}
                          style={{ marginTop: 6, lineHeight: 20 }}
                        >{text}</IOSText>
                      )
                ))
              }
            </View>
          )
        : null}
    </View>
  )
}
