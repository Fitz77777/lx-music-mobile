import { memo, useState } from 'react'
import { Pressable, View } from 'react-native'

import { navigations } from '@/navigation'
import { usePlayerMusicInfo, useIsPlay, useProgress } from '@/store/player/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import { LIST_IDS } from '@/config/constant'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { iosPad } from '@/theme/ios/tokens'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import Image from '@/components/common/Image'
import GlassSurface from '@/components/ios/Glass'
import { formatMusicName } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import { useKeyboard } from '@/utils/hooks'
import PlaySidePanel from '@/components/player/PlaySidePanel'

const BTN_SIZE = 34
const PLAY_SIZE = 42
const PIC_SIZE = 52
const BAR_HEIGHT = iosPad.playerBarHeight

/**
 * 平板播放条（原型 tablet.html .player-bar）。
 *
 * 横跨内容区底部的玻璃条：封面 / 歌曲信息 / 上一首·播放·下一首 / 播放队列，
 * 顶部是一条 2pt 的播放进度线。
 */
export default memo(() => {
  const { colors, accent, spacing } = useIOSTheme()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const { progress: playProgress } = useProgress()
  const autoHidePlayBar = useSettingValue('common.autoHidePlayBar')
  const downloadFileName = useSettingValue('download.fileName')
  const { keyboardShown } = useKeyboard()
  const [queueVisible, setQueueVisible] = useState(false)

  const title = musicInfo.id
    ? musicInfo.singer
      ? formatMusicName(downloadFileName, musicInfo.name, musicInfo.singer)
      : musicInfo.name
    : ''

  const openDetail = () => {
    if (!musicInfo.id) return
    navigations.pushPlayDetailScreen(commonState.componentIds.home!)
  }

  const handleLongPress = () => {
    const listId = playerState.playMusicInfo.listId
    if (!listId || listId == LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }

  if (autoHidePlayBar && keyboardShown) return null

  return (
    <View pointerEvents="box-none" style={{ height: BAR_HEIGHT }}>
      <GlassSurface
        glass
        androidBlur
        nativeGlass
        radius={iosPad.playerBarRadius}
        shadow="float"
        style={{ height: BAR_HEIGHT }}
        contentStyle={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Pressable
          onPress={openDetail}
          onLongPress={handleLongPress}
          accessibilityRole="button"
          accessibilityLabel={title}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 }}
        >
          <Image
            url={musicInfo.pic}
            style={{
              width: PIC_SIZE,
              height: PIC_SIZE,
              borderRadius: 14,
              backgroundColor: colors.tertiaryFill,
            }}
          />
          <View style={{ flex: 1, minWidth: 0, marginLeft: spacing.md, justifyContent: 'center' }}>
            <IOSText size={13.5} weight="700" numberOfLines={1}>{title}</IOSText>
            <IOSText size={10.5} color={colors.secondaryLabel} numberOfLines={1} style={{ marginTop: 3 }}>
              {musicInfo.singer ?? ''}
            </IOSText>
          </View>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <Pressable
            onPress={() => { markTimeoutExitInteraction(); void playPrev() }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="prev"
            style={({ pressed }) => ({
              width: BTN_SIZE,
              height: BTN_SIZE,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <IOSIcon name="prevMusic" size={18} color={colors.label} />
          </Pressable>
          <Pressable
            onPress={() => { markTimeoutExitInteraction(); togglePlay() }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isPlay ? 'pause' : 'play'}
            style={({ pressed }) => ({
              width: PLAY_SIZE,
              height: PLAY_SIZE,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <IOSIcon name={isPlay ? 'pause' : 'play'} size={22} color={colors.label} />
          </Pressable>
          <Pressable
            onPress={() => { markTimeoutExitInteraction(); void playNext() }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="next"
            style={({ pressed }) => ({
              width: BTN_SIZE,
              height: BTN_SIZE,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <IOSIcon name="nextMusic" size={18} color={colors.label} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => { setQueueVisible(true) }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="queue"
          style={({ pressed }) => ({
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            backgroundColor: pressed ? colors.secondaryFill : 'transparent',
          })}
        >
          <IOSIcon name="queue" size={18} color={colors.label} strokeWidth={2.5} />
        </Pressable>
      </GlassSurface>

      {/* 顶部播放进度线（原型 .pb-seek） */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          top: 0,
          height: 2,
          borderRadius: 2,
          overflow: 'hidden',
          backgroundColor: colors.fill,
        }}
      >
        <View style={{
          height: '100%',
          width: `${Math.max(0, Math.min(1, playProgress)) * 100}%`,
          borderRadius: 2,
          backgroundColor: accent,
        }} />
      </View>

      <PlaySidePanel
        visible={queueVisible}
        showComments={false}
        onClose={() => { setQueueVisible(false) }}
      />
    </View>
  )
})
