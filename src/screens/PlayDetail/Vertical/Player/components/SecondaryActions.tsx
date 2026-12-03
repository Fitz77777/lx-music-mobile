import { useRef } from 'react'
import { Pressable, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import playerState from '@/store/player/state'

const Action = ({ icon, label, color, onPress }: {
  icon: string
  label: string
  color: string
  onPress: () => void
}) => {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        height: 30,
        borderRadius: 999,
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.95 : 1 }],
      })}
    >
      <IOSIcon name={icon} size={15} color={color} />
      <IOSText size={11} color={color} numberOfLines={1} allowFontScaling={false}>{label}</IOSText>
    </Pressable>
  )
}

/** 播放页最底部次要操作（原型 secondary）：流体歌词 / 收藏到歌单。 */
export default ({ showLyrics, onToggleLyrics }: {
  showLyrics: boolean
  onToggleLyrics: () => void
}) => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const addRef = useRef<MusicAddModalType>(null)

  const handleAdd = () => {
    const musicInfo = playerState.playMusicInfo.musicInfo
    if (!musicInfo) return
    addRef.current?.show({
      musicInfo: 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo,
      isMove: false,
      listId: playerState.playMusicInfo.listId!,
    })
  }

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 26,
      paddingTop: 2,
      paddingBottom: 4,
    }}>
      <Action
        icon={showLyrics ? 'comment' : 'lyric-on'}
        label={showLyrics ? t('play_detail_cover_view') : t('play_detail_lyric_view')}
        color={colors.secondaryLabel}
        onPress={onToggleLyrics}
      />
      <Action
        icon="add-music"
        label={t('play_detail_add_playlist')}
        color={colors.secondaryLabel}
        onPress={handleAdd}
      />
      <MusicAddModal ref={addRef} />
    </View>
  )
}
