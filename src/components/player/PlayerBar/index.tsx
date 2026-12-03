import { memo, useContext } from 'react'
import { Animated, Pressable, View } from 'react-native'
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
import { OverlayProgressContext } from '@/navigation/overlayTransition'

const PIC_SIZE = 34
const CARD_HEIGHT = 54

/**
 * iOS 26 浮动迷你播放器（原型 .mini）：
 * 左右 21pt、高 54pt、全圆角液态玻璃，封面 + 歌名/歌手 + 上一曲/播放/下一曲。
 * 点击封面或信息区进入全屏播放页；长按跳转到当前播放列表位置。
 */
export default memo(({ isHome = false }: { isHome?: boolean }) => {
  const { colors } = useIOSTheme()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const autoHidePlayBar = useSettingValue('common.autoHidePlayBar')
  const downloadFileName = useSettingValue('download.fileName')
  const { keyboardShown } = useKeyboard()
  const overlayProgress = useContext(OverlayProgressContext)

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

  if (autoHidePlayBar && keyboardShown) return null

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        { paddingHorizontal: 21, paddingBottom: 10 },
        overlayProgress
          ? {
              opacity: overlayProgress.interpolate({ inputRange: [0.8, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ translateY: overlayProgress.interpolate({ inputRange: [0.8, 1], outputRange: [12, 0], extrapolate: 'clamp' }) }],
            }
          : null,
      ]}
    >
      <GlassSurface
        radius={999}
        intensity="regular"
        fill={colors.miniBackground}
        androidBlur
        shadow="float"
        style={{ height: CARD_HEIGHT, elevation: 6 }}
        contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 6 }}
      >
        <Pressable
          onPress={openDetail}
          onLongPress={handleLongPress}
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
        <Pressable
          onPress={() => { markTimeoutExitInteraction(); void playPrev() }}
          hitSlop={4}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
        >
          <IOSIcon name="prevMusic" size={18} color={colors.label} />
        </Pressable>
        <Pressable
          onPress={() => { markTimeoutExitInteraction(); togglePlay() }}
          hitSlop={4}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            marginHorizontal: 2,
            backgroundColor: colors.glassThin,
            borderWidth: 1,
            borderColor: colors.glassHighlight,
          }}
        >
          <IOSIcon name={isPlay ? 'pause' : 'play'} size={17} color={colors.label} />
        </Pressable>
        <Pressable
          onPress={() => { markTimeoutExitInteraction(); void playNext() }}
          hitSlop={4}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
        >
          <IOSIcon name="nextMusic" size={18} color={colors.label} />
        </Pressable>
      </GlassSurface>
    </Animated.View>
  )
})
