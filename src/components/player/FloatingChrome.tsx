import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Animated, View, type LayoutChangeEvent } from 'react-native'

import { NAV_MENUS } from '@/config/constant'
import { useI18n } from '@/lang'
import IOSTabBar, { type TabBarItem } from '@/components/ios/TabBar'
import PlayerBar from '@/components/player/PlayerBar'
import { getFloatingChromeHidden, subscribeFloatingChromeHidden } from './chromeVisibility'

const TAB_IDS = ['nav_recommend', 'nav_songlist', 'nav_top', 'nav_love'] as const
const TABBAR_HEIGHT = 62
const MINI_HEIGHT = 54
/** 原型：迷你播放器 bottom 91、标签栏 top 83 → 间距 8 */
const CHROME_GAP = 8
const CHROME_BOTTOM = 21
const MINI_BOTTOM = CHROME_BOTTOM + TABBAR_HEIGHT + CHROME_GAP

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
  // 多选模式：整块底部 Chrome 让位给批量操作条
  const hidden = useSyncExternalStore(subscribeFloatingChromeHidden, getFloatingChromeHidden)
  const chromeAnim = useRef(new Animated.Value(1)).current

  useEffect(() => {
    Animated.timing(chromeAnim, {
      toValue: hidden ? 0 : 1,
      duration: 260,
      useNativeDriver: true,
    }).start()
  }, [hidden, chromeAnim])

  const tabActiveId = activeId == 'nav_search' ? 'nav_recommend' : activeId
  const items: TabBarItem[] = NAV_MENUS
    .filter(menu => (TAB_IDS as readonly string[]).includes(menu.id))
    .map(menu => ({
      id: menu.id,
      label: menu.id == 'nav_love' ? t('mine') : t(menu.id),
      icon: menu.icon,
    }))

  if (!showMini && !showTabbar) return null

  const chromeHeight = MINI_BOTTOM + MINI_HEIGHT

  return (
    <View
      pointerEvents={hidden ? 'none' : 'box-none'}
      onLayout={onLayout}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: chromeHeight }}
    >
      <Animated.View
        style={{
          flex: 1,
          opacity: chromeAnim,
          transform: [
            { translateY: chromeAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) },
          ],
        }}
      >
        {showMini
          ? (
              <Animated.View style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: MINI_BOTTOM,
                zIndex: 2,
                transform: [
                  // 首页时在 Tabbar 上方；推入页下沉到安全区上方
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, MINI_BOTTOM - CHROME_BOTTOM] }) },
                  { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) },
                ],
              }}>
                <PlayerBar isHome={miniIsHome} flush />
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
                  bottom: CHROME_BOTTOM,
                  zIndex: 1,
                  opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [
                    { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 120] }) },
                    { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
                  ],
                }}
              >
                <View style={{ paddingHorizontal: 21 }}>
                  <IOSTabBar items={items} activeId={tabActiveId} onChange={onChange} />
                </View>
              </Animated.View>
            )
          : null}
      </Animated.View>
    </View>
  )
}
