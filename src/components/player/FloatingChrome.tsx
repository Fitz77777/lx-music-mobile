import { Animated, Platform, SafeAreaView, View, type LayoutChangeEvent } from 'react-native'

import { NAV_MENUS } from '@/config/constant'
import { useI18n } from '@/lang'
import IOSTabBar, { type TabBarItem } from '@/components/ios/TabBar'
import PlayerBar from '@/components/player/PlayerBar'

const TAB_IDS = ['nav_recommend', 'nav_songlist', 'nav_top', 'nav_love'] as const

export interface FloatingChromeProps {
  /** 0 = 首页状态，1 = 推入页完全展开 */
  progress: Animated.Value
  activeId: string
  onChange: (id: string) => void
  showTabbar?: boolean
  showMini?: boolean
  miniIsHome?: boolean
  interactiveTabbar?: boolean
  /** 推入页没有 Tabbar 时，MiniPlayer 需要避让的底部安全区 */
  bottomInset?: number
  onLayout?: (e: LayoutChangeEvent) => void
}

/**
 * 悬浮在页面之上的底部 Chrome：MiniPlayer + Tabbar。
 * 首页和推入页共用同一套结构，推入时 Mini 下沉 70pt、Tabbar 下沉 90pt 并淡出。
 */
export default ({
  progress,
  activeId,
  onChange,
  showTabbar = true,
  showMini = true,
  miniIsHome = false,
  interactiveTabbar = true,
  bottomInset = 0,
  onLayout,
}: FloatingChromeProps) => {
  const t = useI18n()

  const tabActiveId = activeId == 'nav_search' ? 'nav_recommend' : activeId
  const items: TabBarItem[] = NAV_MENUS
    .filter(menu => (TAB_IDS as readonly string[]).includes(menu.id))
    .map(menu => ({
      id: menu.id,
      label: menu.id == 'nav_love' ? t('mine') : t(menu.id),
      icon: menu.icon,
    }))

  if (!showMini && !showTabbar) return null

  return (
    <View
      pointerEvents="box-none"
      onLayout={onLayout}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
    >
      {showMini
        ? (
            <Animated.View style={{
              zIndex: 2,
              backgroundColor: 'transparent',
              marginBottom: showTabbar ? 8 : 0,
              paddingBottom: bottomInset,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [70 - bottomInset, 0] }) },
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
