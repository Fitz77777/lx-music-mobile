import { memo, useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, View, type StyleProp, type ViewStyle } from 'react-native'
import { navigations } from '@/navigation'
import { usePlayerMusicInfo, useIsPlay } from '@/store/player/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import { LIST_IDS } from '@/config/constant'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import GlassSurface from '@/components/ios/Glass'
import CoverArt from '@/components/ios/CoverArt'
import { formatMusicName } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import { useKeyboard } from '@/utils/hooks'

const PIC_SIZE = 34
const CARD_HEIGHT = 54

/** 迷你播放器里的圆形按钮：按下放大、松手回弹 */
const PressIcon = memo(({ onPress, children, style }: {
  onPress: () => void
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) => {
  const scale = useRef(new Animated.Value(1)).current
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        Animated.spring(scale, {
          toValue: 1.14,
          useNativeDriver: true,
          damping: 13,
          stiffness: 300,
          mass: 0.6,
        }).start()
      }}
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 16,
          stiffness: 240,
          mass: 0.8,
        }).start()
      }}
      hitSlop={4}
      style={style}
    >
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  )
})

/**
 * iOS 26 浮动迷你播放器（原型 .mini）：
 * 左右 21pt、高 54pt、全圆角液态玻璃，封面 + 歌名/歌手 + 上一曲/播放/下一曲。
 * 点击封面或信息区进入全屏播放页；长按跳转到当前播放列表位置。
 */
export default memo(({ isHome = false, flush = false }: { isHome?: boolean, /** 底部不再留 10pt（悬浮 Chrome 里由外层控制间距） */ flush?: boolean }) => {
  const { colors, withAlpha } = useIOSTheme()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const autoHidePlayBar = useSettingValue('common.autoHidePlayBar')
  const downloadFileName = useSettingValue('download.fileName')
  const { keyboardShown } = useKeyboard()
  // 按压整卡（进入播放页）时轻微放大
  const cardScale = useRef(new Animated.Value(1)).current

  const title = musicInfo.id
    ? musicInfo.singer
      ? formatMusicName(downloadFileName, musicInfo.name, musicInfo.singer)
      : musicInfo.name
    : ''

  const subtitle = musicInfo.singer ?? ''

  const openDetail = () => {
    if (!musicInfo.id) return
    navigations.pushPlayDetailScreen(commonState.componentIds.home!)
  }

  const handleLongPress = () => {
    if (!isHome) return
    const listId = playerState.playMusicInfo.listId
    if (!listId || listId == LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }

  // 键盘弹出时只淡出，不卸载：卸载之后键盘一收就会重新挂载，
  // 而那时底部 Chrome 已经升到一半，迷你播放器会整块「突然出现」。
  // 保持挂载后它和标签栏在同一个容器里，一起从底部升起。
  const keyboardHidden = autoHidePlayBar && keyboardShown
  const keyboardAnim = useRef(new Animated.Value(keyboardHidden ? 0 : 1)).current

  useEffect(() => {
    Animated.timing(keyboardAnim, {
      toValue: keyboardHidden ? 0 : 1,
      duration: keyboardHidden ? 160 : 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [keyboardAnim, keyboardHidden])

  return (
    <Animated.View
      pointerEvents={keyboardHidden ? 'none' : 'box-none'}
      style={{
        paddingHorizontal: 21,
        paddingBottom: flush ? 0 : 10,
        opacity: keyboardAnim,
        transform: [
          { translateY: keyboardAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          { scale: cardScale },
        ],
      }}
    >
      <GlassSurface
        nativeGlass
        radius={999}
        intensity="regular"
        blurMaterial={Platform.OS == 'ios' ? 'chrome' : 'thin'}
        fill={Platform.OS == 'ios' ? colors.chromeGlass : withAlpha(colors.miniBackground, 0.86)}
        shadow="float"
        style={{ height: CARD_HEIGHT, elevation: 6 }}
        contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 6 }}
      >
        <Pressable
          onPress={openDetail}
          onLongPress={handleLongPress}
          onPressIn={() => {
            Animated.spring(cardScale, {
              toValue: 1.02,
              useNativeDriver: true,
              damping: 14,
              stiffness: 260,
              mass: 0.7,
            }).start()
          }}
          onPressOut={() => {
            Animated.spring(cardScale, {
              toValue: 1,
              useNativeDriver: true,
              damping: 16,
              stiffness: 220,
              mass: 0.8,
            }).start()
          }}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 }}
        >
          <CoverArt
            url={musicInfo.pic ?? undefined}
            seed={musicInfo.name ?? title}
            size={PIC_SIZE}
            radius={10}
          />
          <View style={{ flex: 1, minWidth: 0, marginLeft: 10, justifyContent: 'center' }}>
            <IOSText size={13.5} weight="600" numberOfLines={1}>{title}</IOSText>
            <IOSText
              size={11}
              color={colors.secondaryLabel}
              numberOfLines={1}
              style={{ marginTop: 2 }}
            >{subtitle}</IOSText>
          </View>
        </Pressable>
        <PressIcon
          onPress={() => { markTimeoutExitInteraction(); void playPrev() }}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
        >
          <IOSIcon name="prevMusic" size={18} color={colors.label} />
        </PressIcon>
        <PressIcon
          onPress={() => { markTimeoutExitInteraction(); togglePlay() }}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            marginHorizontal: 2,
          }}
        >
          <IOSIcon name={isPlay ? 'pause' : 'play'} size={18} color={colors.label} />
        </PressIcon>
        <PressIcon
          onPress={() => { markTimeoutExitInteraction(); void playNext() }}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
        >
          <IOSIcon name="nextMusic" size={18} color={colors.label} />
        </PressIcon>
      </GlassSurface>
    </Animated.View>
  )
})
