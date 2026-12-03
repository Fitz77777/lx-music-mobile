import { useRef } from 'react'
import { Pressable, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import GlassSurface from '@/components/ios/Glass'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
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
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        height: '100%',
        opacity: pressed ? 0.65 : 1,
        transform: [{ scale: pressed ? 0.95 : 1 }],
      })}
    >
      <IOSIcon name={icon} size={15} color={color} />
      <IOSText size={11} color={color} numberOfLines={1} allowFontScaling={false}>{label}</IOSText>
    </Pressable>
  )
}

/** 播放页最底部次要操作（原型 .secondary）：流体歌词 / 一键换源 / 收藏到歌单。 */
export default ({ showLyrics, onToggleLyrics }: {
  showLyrics: boolean
  onToggleLyrics: () => void
}) => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const addRef = useRef<MusicAddModalType>(null)
  const toggleRef = useRef<MusicToggleModalType>(null)

  const getPlayingInfo = () => {
    const musicInfo = playerState.playMusicInfo.musicInfo
    if (!musicInfo) return null
    return 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo
  }

  const handleAdd = () => {
    const info = getPlayingInfo()
    if (!info) return
    addRef.current?.show({
      musicInfo: info,
      isMove: false,
      listId: playerState.playMusicInfo.listId!,
    })
  }

  const handleSwap = () => {
    const info = getPlayingInfo()
    if (!info) return
    if (info.source == 'local') {
      toast(t('play_detail_swap_local_tip'))
      return
    }
    toggleRef.current?.show({
      musicInfo: info,
      listId: playerState.playMusicInfo.listId ?? '',
    })
  }

  return (
    <View style={{ marginHorizontal: 16, marginTop: 8 }}>
      <GlassSurface
        radius={14}
        intensity="thin"
        shadow="none"
        style={{ height: 42 }}
        contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
      >
        <Action
          icon={showLyrics ? 'comment' : 'lyric-on'}
          label={showLyrics ? t('play_detail_cover_view') : t('play_detail_lyric_view')}
          color={colors.secondaryLabel}
          onPress={onToggleLyrics}
        />
        <View style={{ width: 1, height: 16, backgroundColor: colors.rowSeparator }} />
        <Action
          icon="available_updates"
          label={t('play_detail_swap_source')}
          color={colors.secondaryLabel}
          onPress={handleSwap}
        />
        <View style={{ width: 1, height: 16, backgroundColor: colors.rowSeparator }} />
        <Action
          icon="add-music"
          label={t('play_detail_add_playlist')}
          color={colors.secondaryLabel}
          onPress={handleAdd}
        />
      </GlassSurface>
      <MusicAddModal ref={addRef} />
      <MusicToggleModal ref={toggleRef} />
    </View>
  )
}
