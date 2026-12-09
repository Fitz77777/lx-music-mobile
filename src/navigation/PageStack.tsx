import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'

import FloatingChrome, { FLOATING_CHROME_HEIGHT } from '@/components/player/FloatingChrome'
import { setNavActiveId } from '@/core/common'
import { useNavActiveId } from '@/store/common/hook'
import { useIsPad } from '@/utils/hooks'
import { getPages, pageChromeProgress, subscribePages } from './pageStackStore'
import { SafeAreaTopOverrideProvider } from '@/utils/hooks/useSafeAreaInsets'
import { searchChromeProgress } from './searchChrome'
import { resetSettingsSwipe, settingsSwipeProgress } from './settingsSwipe'
import { useSheetOpen } from './sheetOpen'
import { PAGE_COMPONENTS } from './pageScreens'

const BASE_Z = 10
/** Chrome 滑入/滑出时长与曲线，和推入页收起时（pageChromeProgress）保持一致 */
const CHROME_SLIDE_DURATION = 500
const chromeSlideEase = Easing.bezier(0.32, 0.72, 0, 1)

/**
 * 首页内的页面栈 + 全局唯一的底部 Chrome。
 *
 * 普通手机：Chrome 常驻，页面只是它背后的内容；推入页时 Chrome 在同一个实例上
 * 收起/展开，所以不会出现重建窗口或两套玻璃叠加。
 * 平板：首页自己有 PadPlayerBar，只有推入页存在时才显示页面 Chrome（保持旧行为）。
 */
export interface PageStackProps {
  /**
   * 平板：内容区（右侧卡片）在窗口里的矩形。非播放页的推入页会占据这块区域，
   * 左侧导航与底部播放条保持可见；播放页（纵向）仍然全屏。
   */
  contentRect?: { left: number, top: number, width: number, height: number } | null
}

export default ({ contentRect }: PageStackProps) => {
  const pages = useSyncExternalStore(subscribePages, getPages)
  const activeId = useNavActiveId()
  const isPad = useIsPad()

  const top = pages[pages.length - 1]
  const topZ = BASE_Z + Math.max(0, pages.length - 1) * 2
  // 顶部页面本身不显示 Chrome（播放页/设置/评论）时，把 Chrome 放在它下面。
  // 连续多个「不显示 Chrome」的页面（播放页 → 评论页）要放到最下面那层之下，
  // 否则推入/返回的转场里会从页面边缘露出迷你播放器和标签栏。
  let chromeHostZ = topZ
  if (top && top.chrome == 'none') {
    for (let i = pages.length - 1; i >= 0; i--) {
      if (pages[i].chrome != 'none') break
      chromeHostZ = BASE_Z + i * 2
    }
  }
  const chromeZ = !top || top.chrome != 'none' ? topZ + 1 : chromeHostZ - 1
  const showChrome = !isPad || pages.length > 0
  const isSettings = activeId == 'nav_setting'
  // 底部弹层（底部面板）打开时整块 Chrome 让位。
  // 设置页是标签页而不是推入页：进出时整块 Chrome（迷你播放器 + 标签栏）
  // 沿 Y 轴滑出/滑入，和从歌单页返回时「向上呼出」的观感一致。
  // 0 = Chrome 正常停在底部，1 = 整块滑出屏幕下方。
  // 设置页始终保留 Chrome 实例（停在屏幕外），右滑时才能跟着手指一起上升。
  const sheetOpen = useSheetOpen()
  const chromeHidden = isSettings || sheetOpen
  const chromeSlide = useRef(new Animated.Value(chromeHidden ? 1 : 0)).current
  // 推入页进度 + 搜索浮层下沉进度（FloatingChrome 内部会 clamp 到 [0,1]）
  const chromeProgress = useMemo(() => Animated.add(pageChromeProgress, searchChromeProgress), [])

  useEffect(() => {
    // 重新进入设置页时把右滑进度归零（监听器在下一个 effect 才挂上，不会打断入场动画）
    if (isSettings) resetSettingsSwipe()
    Animated.timing(chromeSlide, {
      toValue: chromeHidden ? 1 : 0,
      duration: CHROME_SLIDE_DURATION,
      easing: chromeSlideEase,
      useNativeDriver: true,
    }).start()
  }, [chromeHidden, chromeSlide, isSettings])

  // 设置页右滑时，Chrome 的上升与页面位移用同一个进度，松手时自然同步
  useEffect(() => {
    if (!isSettings) return
    const listenerId = settingsSwipeProgress.addListener(({ value }) => {
      chromeSlide.setValue(1 - value)
    })
    return () => { settingsSwipeProgress.removeListener(listenerId) }
  }, [chromeSlide, isSettings])

  return (
    <View pointerEvents="box-none" style={styles.root}>
      {
        pages.map((page, index) => {
          const Page = PAGE_COMPONENTS[page.name]
          if (!Page) return null
          return (
            <View
              key={page.id}
              pointerEvents="box-none"
              style={[
                // 平板：非播放页只占右侧内容区，左侧导航与底部播放条保持可见
                isPad && contentRect && page.mode != 'vertical'
                  ? {
                      position: 'absolute',
                      left: contentRect.left,
                      top: contentRect.top,
                      width: contentRect.width,
                      height: contentRect.height,
                    }
                  : styles.page,
                { zIndex: BASE_Z + index * 2 },
              ]}
            >
              {isPad && contentRect && page.mode != 'vertical'
                ? (
                    // 平板内容区里的推入页起点已在状态栏下方，页内不再补顶部安全区
                    <SafeAreaTopOverrideProvider value={0}>
                      <Page componentId={page.id} {...page.props} />
                    </SafeAreaTopOverrideProvider>
                  )
                : <Page componentId={page.id} {...page.props} />}
            </View>
          )
        })
      }
      {
        !isPad && showChrome
          ? (
              <Animated.View
                pointerEvents={chromeHidden || (top && top.chrome == 'none') ? 'none' : 'box-none'}
                style={[styles.chrome, {
                  zIndex: chromeZ,
                  transform: [{
                    translateY: chromeSlide.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, FLOATING_CHROME_HEIGHT],
                    }),
                  }],
                }]}
              >
                <FloatingChrome
                  progress={chromeProgress}
                  activeId={activeId}
                  onChange={id => { setNavActiveId(id as Parameters<typeof setNavActiveId>[0]) }}
                  showMini
                  showTabbar
                  miniIsHome={pages.length == 0}
                  interactiveTabbar={pages.length == 0 && !isSettings}
                />
              </Animated.View>
            )
          : null
      }
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
  },
  page: {
    ...StyleSheet.absoluteFillObject,
  },
  chrome: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: FLOATING_CHROME_HEIGHT,
  },
})
