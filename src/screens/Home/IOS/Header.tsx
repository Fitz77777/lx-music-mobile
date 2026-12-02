import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useI18n } from '@/lang'
import { useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIsPad } from '@/utils/hooks'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSLink from '@/components/ios/Link'
import IOSText from '@/components/ios/Text'

/**
 * iOS 26 大标题栏（原型 .page-head）：34pt 粗体标题 + 右侧圆形玻璃动作按钮。
 * 推荐页进入搜索；歌单页「打开」歌单链接；排行榜「全部」；我的页齿轮进设置。
 */
export default () => {
  const t = useI18n()
  const id = useNavActiveId()
  const { accent } = useIOSTheme()
  const isPad = useIsPad()
  const showBoardsButton = id == 'nav_top' && !isPad
  const [boardName, setBoardName] = useState('')

  useEffect(() => {
    const handler = (name: string) => { setBoardName(name) }
    global.app_event.on('leaderboardBoundChange', handler)
    return () => {
      global.app_event.off('leaderboardBoundChange', handler)
    }
  }, [])

  const title = id == 'nav_top' && boardName ? boardName : t(id)

  // 搜索页自带搜索栏；推荐页把大标题放进滚动内容里（原型行为），这里不再重复
  if (id == 'nav_search' || id == 'nav_recommend' || id == 'nav_love') return null

  const renderRight = () => {
    if (id == 'nav_songlist' || showBoardsButton) {
      return (
        <Pressable
          onPress={() => {
            if (id == 'nav_songlist') global.app_event.showSonglistOpenList()
            else global.app_event.showLeaderboardBoards()
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={id == 'nav_songlist' ? t('songlist_open') : t('leaderboard_all')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingVertical: 4,
            paddingHorizontal: 4,
          }}
        >
          {id == 'nav_songlist' ? <IOSLink size={18} color={accent} /> : null}
          <IOSText size={15} weight="500" color={accent}>
            {id == 'nav_songlist' ? t('songlist_open') : t('leaderboard_all')}
          </IOSText>
        </Pressable>
      )
    }
    if (id == 'nav_setting') {
      return (
        <Pressable
          onPress={() => { setNavActiveId('nav_love') }}
          hitSlop={8}
          accessibilityRole="button"
          style={{ paddingHorizontal: 8, paddingVertical: 6 }}
        >
          <IOSText size={17} weight="600" color={accent}>{t('done')}</IOSText>
        </Pressable>
      )
    }
    return null
  }

  const right = renderRight()

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingTop: 6,
      paddingHorizontal: 20,
      paddingBottom: 10,
    }}>
      <IOSText
        size={id == 'nav_setting' ? 30 : 34}
        weight="700"
        numberOfLines={1}
        style={{ flex: 1, letterSpacing: -0.4 }}
      >{title}</IOSText>
      {right ? <View style={{ marginBottom: 5 }}>{right}</View> : null}
    </View>
  )
}
