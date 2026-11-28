import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useI18n } from '@/lang'
import { useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useHorizontalMode, useIsPad } from '@/utils/hooks'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSIcon from '@/components/ios/Icon'
import IOSLink from '@/components/ios/Link'
import IOSText from '@/components/ios/Text'

/**
 * iOS 导航栏：34pt 大标题与右侧操作同一行（原型 .nav）。
 * 不再保留 44pt 空操作栏，页面底色直接透出分组灰。
 * 排行榜选中的榜不在常驻 chips 内时，大标题改为当前榜名（原型行为）。
 */
export default () => {
  const t = useI18n()
  const id = useNavActiveId()
  const { colors, accent, spacing, radius } = useIOSTheme()
  // 横屏排行榜把全部榜单平铺在左栏，不再需要「全部榜单」入口
  const isHorizontalMode = useHorizontalMode()
  const isPad = useIsPad()
  const showBoardsButton = id == 'nav_top' && !isHorizontalMode
  const [boardName, setBoardName] = useState('')

  useEffect(() => {
    const handler = (name: string) => { setBoardName(name) }
    global.app_event.on('leaderboardBoundChange', handler)
    return () => {
      global.app_event.off('leaderboardBoundChange', handler)
    }
  }, [])

  const title = id == 'nav_top' && boardName ? boardName : t(id)

  const showListSearch = () => {
    global.app_event.showMylistSearchBar()
  }

  const openSearch = () => {
    setNavActiveId('nav_search')
  }

  const goBack = () => {
    setNavActiveId('nav_recommend')
  }

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingTop: 6,
      paddingHorizontal: spacing.xl,
      paddingBottom: 10,
      backgroundColor: colors.canvas,
    }}>
      {
        id == 'nav_search'
          ? (
              <Pressable
                onPress={goBack}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('back')}
                style={{
                  width: 32,
                  height: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 2,
                }}
              >
                <IOSIcon name="chevron-left" size={24} color={accent} />
              </Pressable>
            )
          : null
      }
      <IOSText variant="largeTitle" numberOfLines={1} style={{ flex: 1 }}>{title}</IOSText>
      {id == 'nav_songlist' || showBoardsButton
        ? (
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
                marginBottom: 4,
              }}
            >
              {id == 'nav_songlist' ? <IOSLink size={19} color={accent} /> : null}
              <IOSText
                size={id == 'nav_songlist' ? 16 : 15}
                weight="500"
                color={accent}
              >
                {id == 'nav_songlist' ? t('songlist_open') : t('leaderboard_all')}
              </IOSText>
            </Pressable>
          )
        : id == 'nav_recommend' && isPad
          ? (
              <Pressable
                onPress={openSearch}
                accessibilityRole="button"
                accessibilityLabel={t('nav_search')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  width: 260,
                  height: 36,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.control,
                  backgroundColor: colors.tertiaryFill,
                  marginBottom: 4,
                }}
              >
                <IOSIcon name="search-2" size={16} color={colors.secondaryLabel} />
                <IOSText variant="subheadline" color={colors.secondaryLabel} numberOfLines={1}>{t('search_input_placeholder')}</IOSText>
              </Pressable>
            )
          : id == 'nav_love' || id == 'nav_recommend'
            ? (
                <Pressable
                  onPress={id == 'nav_love' ? showListSearch : openSearch}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('nav_search')}
                  style={{
                    width: 32,
                    height: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 2,
                  }}
                >
                  <IOSIcon name="search-2" size={20} color={accent} />
                </Pressable>
              )
            : null}
    </View>
  )
}
