import { Animated, Platform, SafeAreaView, View, type LayoutChangeEvent } from 'react-native'

import { NAV_MENUS } from '@/config/constant'
import { useI18n } from '@/lang'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import IOSTabBar, { type TabBarItem } from '@/components/ios/TabBar'
import PlayerBar from '@/components/player/PlayerBar'

const TAB_IDS = ['nav_recommend', 'nav_songlist', 'nav_top', 'nav_love'] as const
const TABBAR_HEIGHT = 62
const MINI_HEIGHT = 54
const MINI_PADDING = 10
const CHROME_GAP = 8

export interface FloatingChromeProps {
  /** 0 = 首页状态，1 = 推入页完全展开 */
  progress: Animated.Value
  activeId: string
  onChange: (id: string) => void
  showTabbar?: boolean
  showMini?: boolean
  miniIsHome?: boolean
  interactiveTabbar?: boolean
  onLayout?: (e: LayoutChangeEvent) => void
}

/**
 * 悬浮在页面之上的底部 Chrome：MiniPlayer + Tabbar。
 *
 * 两层都绝对定位：Tabbar 贴底，MiniPlayer 固定在 Tabbar 上方 8pt。
 * 推入时 Mini 下沉到底部安全区上方，Tabbar 向下滑出并淡出。
 */
export default ({
  progress,
  activeId,
  onChange,
  showTabbar = true,
  showMini = true,
  miniIsHome = false,
  interactiveTabbar = true,
  onLayout,
}: FloatingChromeProps) => {
  const t = useI18n()
  const insets = useSafeAreaInsets()
  const safeBottom = insets.bottom

  const tabActiveId = activeId == 'nav_search' ? 'nav_recommend' : activeId
  const items: TabBarItem[] = NAV_MENUS
    .filter(menu => (TAB_IDS as readonly string[]).includes(menu.id))
    .map(menu => ({
      id: menu.id,
      label: menu.id == 'nav_love' ? t('mine') : t(menu.id),
      icon: menu.icon,
    }))

  if (!showMini && !showTabbar) return null

  const chromeHeight = safeBottom + CHROME_GAP + MINI_HEIGHT + MINI_PADDING + TABBAR_HEIGHT

  return (
    <View
      pointerEvents="box-none"
      onLayout={onLayout}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: chromeHeight }}
    >
      {showMini
        ? (
            <Animated.View style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: safeBottom + CHROME_GAP + TABBAR_HEIGHT,
              zIndex: 2,
              transform: [
                // 首页时在 Tabbar 上方；推入页下沉到安全区上方
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -TABBAR_HEIGHT] }) },
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) },
              ],
            }}>
              <PlayerBar isHome={miniIsHome} />
            </Animated.View>
          )
        : null}
      {showTabbar
        ? (
            <Animated.View
              pointerEvents={interactiveTabbar ? 'auto' : 'none'}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 1,
                opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 90] }) },
                  { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
                ],
              }}
            >
              <SafeAreaView style={{ backgroundColor: 'transparent' }}>
                <View style={{ paddingHorizontal: 21, paddingBottom: Platform.OS == 'ios' ? 6 : 14 }}>
                  <IOSTabBar items={items} activeId={tabActiveId} onChange={onChange} />
                </View>
              </SafeAreaView>
            </Animated.View>
          )
        : null}
    </View>
  )
}
