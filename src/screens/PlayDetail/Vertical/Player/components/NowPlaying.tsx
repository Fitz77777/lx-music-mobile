import { memo, useEffect, useState } from 'react'
import { View } from 'react-native'

import IOSText from '@/components/ios/Text'
import { usePlayerMusicInfo, usePlayMusicInfo, usePlayQuality } from '@/store/player/hook'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { getSourceColor } from '@/components/ios/sourceColor'
import { LIST_IDS } from '@/config/constant'
import { getListMusics } from '@/core/list'
import { collectMusic, uncollectMusic } from '@/core/player/player'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import PlayMoreButton from './PlayMoreButton'
import GlassIconButton from './GlassIconButton'
import { PlayerComment, PlayerHeart } from './PlayerIcons'
import { getMusicFormat, getQualityFormat } from '../../../format'

/** 当前歌曲是否已在我的收藏里 */
const useIsLove = (musicId: string | null) => {
  const [isLove, setIsLove] = useState(false)

  useEffect(() => {
    if (!musicId) {
      setIsLove(false)
      return
    }
    let cancelled = false
    const check = () => {
      void getListMusics(LIST_IDS.LOVE).then(list => {
        if (cancelled) return
        setIsLove(list.some(item => item.id == musicId))
      })
    }
    const handleUpdate = (ids: string[]) => {
      if (ids.includes(LIST_IDS.LOVE)) check()
    }
    check()
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [musicId])

  return isLove
}

const IconButton = GlassIconButton

/** 播放页底部歌曲信息（原型 .pc-top）：标题 + 歌手 + 音源/音质 + 收藏/评论/更多。 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const source = (playMusicInfo.musicInfo as LX.Music.MusicInfo | null | undefined)?.source ?? ''
  const sourceNameType = useSettingValue('common.sourceNameType')
  const sourceName = source == 'local' ? t('source_local') : t(`source_${sourceNameType}_${source}` as 'source_alias_wy')
  const color = getSourceColor(source)
  const playQuality = usePlayQuality()
  const qualitySetting = useSettingValue('player.playQuality')
  const format = getQualityFormat(playQuality) || getMusicFormat(playMusicInfo.musicInfo, qualitySetting)
  const isLove = useIsLove(musicInfo.id)

  const handleToggleLove = () => {
    if (isLove) uncollectMusic()
    else collectMusic()
  }

  const handleComment = () => {
    navigations.pushCommentScreen(commonState.componentIds.playDetail!)
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 24, paddingTop: 10 }}>
      <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
        <IOSText size={19} weight="700" numberOfLines={1} style={{ letterSpacing: -0.2 }}>{musicInfo.name}</IOSText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <IOSText size={13} color={colors.secondaryLabel} numberOfLines={1} style={{ flexShrink: 1 }}>{musicInfo.singer}</IOSText>
          <View style={{
            paddingHorizontal: 5,
            paddingVertical: 1,
            borderRadius: 5,
            backgroundColor: color + '1F',
          }}>
            <IOSText size={10} weight="700" color={color} numberOfLines={1}>
              {sourceName}
            </IOSText>
          </View>
          {format
            ? (
                <View style={{
                  paddingHorizontal: 5,
                  paddingVertical: 1,
                  borderRadius: 5,
                  borderWidth: 1,
                  borderColor: colors.tertiaryLabel,
                }}>
                  <IOSText size={10} weight="700" color={colors.tertiaryLabel} numberOfLines={1}>{format}</IOSText>
                </View>
              )
            : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton onPress={handleToggleLove} label="like">
          <PlayerHeart size={22} color={isLove ? accent : colors.label} filled={isLove} />
        </IconButton>
        <IconButton onPress={handleComment} label="comment">
          <PlayerComment size={22} color={colors.label} />
        </IconButton>
        <PlayMoreButton />
      </View>
    </View>
  )
})
