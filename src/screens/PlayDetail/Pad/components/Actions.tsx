import { memo, useEffect, useState } from 'react'
import { View } from 'react-native'

import { LIST_IDS } from '@/config/constant'
import { getListMusics } from '@/core/list'
import { collectMusic, uncollectMusic } from '@/core/player/player'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { usePlayerMusicInfo } from '@/store/player/hook'
import GlassIconButton from '../../Vertical/Player/components/GlassIconButton'
import PlayMoreButton from '../../Vertical/Player/components/PlayMoreButton'
import { PlayerComment, PlayerHeart } from '../../Vertical/Player/components/PlayerIcons'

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

/**
 * 播放页底部操作行（原型 .pv-actions）：
 * 收藏 / 评论 / 更多。图标沿用 iPhone 端新绘制的 SVG（心形 / 气泡 / 竖点），
 * 播放模式与播放队列已经上移到主控制行。
 */
export default memo(({ onShowComment }: { onShowComment: () => void }) => {
  const { colors, accent } = useIOSTheme()
  const musicInfo = usePlayerMusicInfo()
  const isLove = useIsLove(musicInfo.id)

  const handleToggleLove = () => {
    if (isLove) uncollectMusic()
    else collectMusic()
  }

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
    }}>
      <GlassIconButton onPress={handleToggleLove} label="like">
        <PlayerHeart size={22} color={isLove ? accent : colors.label} filled={isLove} />
      </GlassIconButton>
      <GlassIconButton onPress={onShowComment} label="comment">
        <PlayerComment size={22} color={colors.label} />
      </GlassIconButton>
      <PlayMoreButton />
    </View>
  )
})
