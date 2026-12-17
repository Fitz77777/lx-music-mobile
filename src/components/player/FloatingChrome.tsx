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
/** 底部 Chrome 的实际高度（不含屏幕安全区），首页内容需要留出这么多 */
export const FLOATING_CHROME_HEIGHT = MINI_BOTTOM + MINI_HEIGHT

export interface FloatingChromeProps {
  /** 0 = 首页状态，1 = 推入页完全展开 */
  progress: Animated.Value | ReturnType<typeof Animated.add>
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
  const chromeAnim = useRef(new Animated.Value(hidden ? 0 : 1)).current
  // 底部弹层打开时 Chrome 的让位由 PageStack 统一沿 Y 轴滑出/滑入，
  // 这里不再单独做缩放/压暗，避免和滑动叠加。

  useEffect(() => {
    Animated.timing(chromeAnim, {
      toValue: hidden ? 0 : 1,
      duration: 260,
      useNativeDriver: true,
    }).start()
  }, [hidden, chromeAnim])

  // 搜索页 / 设置页不是底部标签：搜索沿用推荐，设置沿用「我的」，
  // 否则切换时选中胶囊会先跳到第 1 个标签，返回时再从「推荐」滑到「我的」。
  const tabActiveId = activeId == 'nav_search'
    ? 'nav_recommend'
    : activeId == 'nav_setting'
      ? 'nav_love'
      : activeId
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
      pointerEvents={hidden ? 'none' : 'box-none'}
      onLayout={onLayout}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: FLOATING_CHROME_HEIGHT }}
    >
      <Animated.View
        pointerEvents="box-none"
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
                  // 首页时在 Tabbar 上方；推入页下沉到安全区上方（原型只有位移，不缩放）
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, MINI_BOTTOM - CHROME_BOTTOM], extrapolate: 'clamp' }) },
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
                  // 原型：标签栏只向下滑出，不做缩放/淡出
                  transform: [
                    { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 120], extrapolate: 'clamp' }) },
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
