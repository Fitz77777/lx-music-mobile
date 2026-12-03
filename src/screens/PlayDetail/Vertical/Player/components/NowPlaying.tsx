import { memo, useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'

import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import { IOSHeart } from '@/components/ios'
import { usePlayerMusicInfo, usePlayMusicInfo } from '@/store/player/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { getSourceColor } from '@/components/ios/sourceColor'
import { LIST_IDS } from '@/config/constant'
import { getListMusics } from '@/core/list'
import { collectMusic, uncollectMusic } from '@/core/player/player'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import PlayMoreButton from './PlayMoreButton'
import { getMusicFormat } from '../../../format'

const BTN = 40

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

const IconButton = ({ children, onPress, label }: {
  children: React.ReactNode
  onPress: () => void
  label: string
}) => {
  const { colors } = useIOSTheme()
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: BTN,
        height: BTN,
        borderRadius: BTN / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.glass,
        borderWidth: 1,
        borderColor: colors.glassBorder,
        opacity: pressed ? 0.75 : 1,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      {children}
    </Pressable>
  )
}

/** 播放页底部歌曲信息（原型 .pc-top）：标题 + 歌手 + 音源/音质 + 收藏/评论/更多。 */
export default memo(() => {
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const { colors, accent } = useIOSTheme()
  const source = (playMusicInfo.musicInfo as LX.Music.MusicInfo | null | undefined)?.source ?? ''
  const color = getSourceColor(source)
  const format = getMusicFormat(playMusicInfo.musicInfo)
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
            borderRadius: 4,
            backgroundColor: color + '1F',
          }}>
            <IOSText size={9.5} weight="700" color={color} numberOfLines={1}>
              {(source || '').toUpperCase()}
            </IOSText>
          </View>
          {format
            ? (
                <View style={{
                  paddingHorizontal: 5,
                  paddingVertical: 1,
                  borderRadius: 4,
                  borderWidth: 1,
                  borderColor: colors.tertiaryLabel,
                }}>
                  <IOSText size={9.5} weight="700" color={colors.tertiaryLabel} numberOfLines={1}>{format}</IOSText>
                </View>
              )
            : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        <IconButton onPress={handleToggleLove} label="like">
          {isLove
            ? <IOSHeart size={20} color={accent} />
            : <IOSIcon name="love" size={20} color={colors.secondaryLabel} />}
        </IconButton>
        <IconButton onPress={handleComment} label="comment">
          <IOSIcon name="comment" size={19} color={colors.secondaryLabel} />
        </IconButton>
        <PlayMoreButton />
      </View>
    </View>
  )
})
