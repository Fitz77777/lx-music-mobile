import { createContext, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  View,
} from 'react-native'
import { Navigation } from 'react-native-navigation'

import { removeComponentId } from '@/core/common'
import { iosScreenRadius } from '@/theme/ios/screenRadius'
import { isPageDragLocked } from './pageDragLock'
import type { PageChromeMode, PageTransitionMode } from './pageConfig'
import {
  animatePageChrome,
  emitPageAppear,
  hasChromePageBelow,
  pageChromeProgress,
  removePage,
} from './pageStackStore'

/** 推入页进度：0 = 完全在右/下方，1 = 完全展开。供页内 mini player 等做联动 */
export const OverlayProgressContext = createContext<Animated.Value | null>(null)

const closers = new Map<string, () => void>()

export const closeOverlay = (componentId: string) => {
  const close = closers.get(componentId)
  if (close) close()
  else void Navigation.dismissOverlay(componentId)
}

const OPEN_DURATION = 420
const CLOSE_DURATION = 420
/** 圆角不能走 native driver，单独用一个 JS 值跟随 progress */
// 与设备屏幕圆角一致（取不到时按屏宽估算）
const PAGE_RADIUS = iosScreenRadius
const DISMISS_DISTANCE = 95
/** 原型 --ease: cubic-bezier(.32,.72,0,1) */
const overlayEase = Easing.bezier(0.32, 0.72, 0, 1)

/**
 * 推入页的转场包装。页面渲染在首页内的页面栈里（见 PageStack），
 * 因此底部 Chrome 不会随页面打开而重建，只会在同一个实例上收起/展开；
 * 玻璃始终采样它背后当前的内容，和首页标签切换的观感一致。
 */
export function withOverlayTransition<P extends { componentId: string }>(
  Component: React.ComponentType<P>,
  mode: PageTransitionMode,
  chrome: PageChromeMode = 'none',
) {
  return function OverlayTransition(props: P) {
    const { componentId } = props
    const { width, height } = Dimensions.get('window')
    const progress = useRef(new Animated.Value(0)).current
    // 圆角不能走 native driver，单独用一个 JS 值跟随 progress：
    // 完全展开时 0（贴合屏幕），开始下拉/滑动时逐渐变成 62 的卡片
    const closingRef = useRef(false)
    const isVertical = mode == 'vertical'

    const close = useCallback(() => {
      if (closingRef.current) return
      closingRef.current = true
      closers.delete(componentId)

      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start(() => {
        removePage(componentId)
      })
      // 还有下层带 Chrome 的页面时保持收起位置；回到首页/无 Chrome 页才落回底部
      if (chrome != 'none') {
        animatePageChrome(hasChromePageBelow(componentId) ? 1 : 0)
      }
    }, [componentId, progress])

    useEffect(() => {
      closingRef.current = false
      closers.set(componentId, close)
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start()
      if (chrome != 'none') animatePageChrome(1)

      // 替代 RNN 的 componentDidAppear
      const appearTimer = setTimeout(() => { emitPageAppear(componentId) }, 0)

      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        close()
        return true
      })
      return () => {
        clearTimeout(appearTimer)
        sub.remove()
        closers.delete(componentId)
        removeComponentId(componentId)
      }
    }, [close, componentId, progress])

    const pan = useMemo(() => PanResponder.create({
      // 横向推入页在 capture 阶段接管右滑，避免被列表的水平手势吃掉；
      // 纵向播放页走冒泡阶段，让歌词列表 / 进度条等可滚动子视图优先处理，
      // 空白区域和封面上的下拉再交给页面收起，做到「任意位置都能下拉」。
      onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
        if (closingRef.current || isVertical || isPageDragLocked()) return false
        return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
      },
      onMoveShouldSetPanResponder: (_evt, gesture) => {
        if (closingRef.current || !isVertical || isPageDragLocked()) return false
        return gesture.dy > 10 && gesture.dy > Math.abs(gesture.dx) * 1.4
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_evt, gesture) => {
        const delta = isVertical ? gesture.dy : gesture.dx
        const size = isVertical ? height : width
        const next = Math.max(0, Math.min(1, 1 - delta / size))
        progress.setValue(next)
        if (chrome != 'none') {
          pageChromeProgress.setValue(hasChromePageBelow(componentId) ? 1 : next)
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(progress, {
          toValue: 1,
          useNativeDriver: true,
          damping: 20,
          stiffness: 240,
          mass: 0.9,
        }).start()
        if (chrome != 'none') {
          Animated.spring(pageChromeProgress, {
            toValue: hasChromePageBelow(componentId) ? 1 : 0,
            useNativeDriver: true,
            damping: 20,
            stiffness: 240,
            mass: 0.9,
          }).start()
        }
      },
      onPanResponderRelease: (_evt, gesture) => {
        const delta = isVertical ? gesture.dy : gesture.dx
        const velocity = isVertical ? gesture.vy : gesture.vx
        if (delta > DISMISS_DISTANCE || velocity > 0.5) {
          close()
          return
        }
        Animated.spring(progress, {
          toValue: 1,
          useNativeDriver: true,
          damping: 20,
          stiffness: 240,
          mass: 0.9,
        }).start()
        if (chrome != 'none') {
          Animated.spring(pageChromeProgress, {
            toValue: 1,
            useNativeDriver: true,
            damping: 20,
            stiffness: 240,
            mass: 0.9,
          }).start()
        }
      },
    }), [close, componentId, height, isVertical, progress, width])

    // Android 设备屏幕圆角不一，推入页容器保留屏幕级圆角会在四角露出下层页面；
    // 统一去掉，iOS 保持原来的卡片圆角
    const pageRadius = Platform.OS == 'android' ? 0 : PAGE_RADIUS
    const transform = isVertical
      ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }]
      : [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }]

    return (
      <View style={styles.root} {...pan.panHandlers}>
        <Animated.View style={[styles.content, { transform }]}>
          {/* 圆角单独一层：progress 走 native driver，borderRadius 只能 JS 驱动 */}
          <Animated.View style={{ flex: 1, borderRadius: pageRadius, overflow: 'hidden' }}>
            <OverlayProgressContext.Provider value={progress}>
              <Component {...props} />
            </OverlayProgressContext.Provider>
          </Animated.View>
        </Animated.View>
      </View>
    )
  }
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
  },
})
