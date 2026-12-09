import { Pressable, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { useIsPlay } from '@/store/player/hook'
import { markTimeoutExitInteraction } from '@/core/player/timeoutExit'
import PlayModeBtn from '../../Vertical/Player/components/MoreBtn/PlayModeBtn'

const PREV_NEXT_ICON_SIZE = 26
const PLAY_ICON_SIZE = 30
const SIDE_BTN_SIZE = 44
const PLAY_BTN_SIZE = 72

const PrevBtn = () => {
  const { colors } = useIOSTheme()
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: SIDE_BTN_SIZE,
        height: SIDE_BTN_SIZE,
        borderRadius: SIDE_BTN_SIZE / 2,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: pressed ? 0.6 : 1,
        transform: [{ scale: pressed ? 0.92 : 1 }],
      })}
      onPress={() => { markTimeoutExitInteraction(); void playPrev() }}
    >
      <IOSIcon name="prevMusic" size={PREV_NEXT_ICON_SIZE} color={colors.label} />
    </Pressable>
  )
}

const NextBtn = () => {
  const { colors } = useIOSTheme()
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: SIDE_BTN_SIZE,
        height: SIDE_BTN_SIZE,
        borderRadius: SIDE_BTN_SIZE / 2,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: pressed ? 0.6 : 1,
        transform: [{ scale: pressed ? 0.92 : 1 }],
      })}
      onPress={() => { markTimeoutExitInteraction(); void playNext() }}
    >
      <IOSIcon name="nextMusic" size={PREV_NEXT_ICON_SIZE} color={colors.label} />
    </Pressable>
  )
}

const TogglePlayBtn = () => {
  const { colors } = useIOSTheme()
  const isPlay = useIsPlay()
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: PLAY_BTN_SIZE,
        height: PLAY_BTN_SIZE,
        borderRadius: PLAY_BTN_SIZE / 2,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
      onPress={() => {
        markTimeoutExitInteraction()
        togglePlay()
      }}
    >
      <IOSIcon name={isPlay ? 'pause' : 'play'} size={PLAY_ICON_SIZE} color={colors.label} />
    </Pressable>
  )
}

/** 播放控制（原型 .pv-controls）：播放模式 / 上一首 / 播放暂停 / 下一首 / 播放队列 */
export default ({ onShowQueue }: { onShowQueue: () => void }) => {
  const { colors } = useIOSTheme()
  return (
    <View style={{
      width: '100%',
      maxWidth: 430,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingHorizontal: 4,
    }}>
      <PlayModeBtn />
      <PrevBtn />
      <TogglePlayBtn />
      <NextBtn />
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => ({
          width: SIDE_BTN_SIZE,
          height: SIDE_BTN_SIZE,
          borderRadius: SIDE_BTN_SIZE / 2,
          justifyContent: 'center',
          alignItems: 'center',
          opacity: pressed ? 0.6 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        })}
        onPress={onShowQueue}
      >
        <IOSIcon name="queue" size={26} color={colors.label} />
      </Pressable>
    </View>
  )
}
