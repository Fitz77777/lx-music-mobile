import { createContext, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native'
import { Navigation } from 'react-native-navigation'
import FloatingChrome from '@/components/player/FloatingChrome'
import { addHomeChromeCover, removeHomeChromeCover } from '@/components/player/chromeVisibility'
import { useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'

/** 推入页进度：0 = 完全在右/下方，1 = 完全展开。供页内 mini player 等做联动 */
export const OverlayProgressContext = createContext<Animated.Value | null>(null)

const closers = new Map<string, () => void>()

export const closeOverlay = (componentId: string) => {
  const close = closers.get(componentId)
  if (close) close()
  else void Navigation.dismissOverlay(componentId)
}

type TransitionMode = 'horizontal' | 'vertical'
type ChromeMode = 'both' | 'mini' | 'none'

const OPEN_DURATION = 420
const CLOSE_DURATION = 420
/** 底部 chrome（迷你播放器/标签栏）比页面稍慢，和原型 0.5s 的过渡一致 */
const CHROME_DURATION = 500
/** 圆角不能走 native driver，单独用一个 JS 值跟随 progress */
const PAGE_RADIUS = 62
const DISMISS_DISTANCE = 95
/** 页面滑出、Chrome 回到首页位置后，再留一点时间让首页 Chrome 完成布局再销毁页面 */
const HANDOFF_DELAY = 100
/** 原型 --ease: cubic-bezier(.32,.72,0,1) */
const overlayEase = Easing.bezier(0.32, 0.72, 0, 1)

/**
 * 把 RNN push 页改成 overlay 页，由 JS 控制整段转场：
 * - 横向：页面从右侧滑入，右滑 1:1 跟手返回
 * - 纵向（播放页）：页面从底部滑入，顶部区域下拉 1:1 位移并微缩
 *
 * 每个带 Chrome 的推入页会渲染自己的一套迷你播放器/标签栏（在页面窗口里，
 * 位于页面内容之上）。它一旦完成布局，就把首页 Chrome 卸载，保证任何时刻
 * 只有一套玻璃可见；关闭时等这套 Chrome 回到首页位置，再交接回首页 Chrome。
 *
 * overlay 的原生背景必须透明，内容整体移动后左侧/顶部会露出下层主页面。
 */
export function withOverlayTransition<P extends { componentId: string }>(
  Component: React.ComponentType<P>,
  mode: TransitionMode,
  chrome: ChromeMode = 'none',
) {
  return function OverlayTransition(props: P) {
    const { componentId } = props
    const activeId = useNavActiveId()
    const { width, height } = Dimensions.get('window')
    const progress = useRef(new Animated.Value(0)).current
    // 圆角不能走 native driver，单独用一个 JS 值跟随 progress：
    // 完全展开时 0（贴合屏幕），开始下拉/滑动时逐渐变成 62 的卡片
    const radius = useRef(new Animated.Value(PAGE_RADIUS)).current
    const chromeProgress = useRef(new Animated.Value(0)).current
    const closingRef = useRef(false)
    const isVertical = mode == 'vertical'

    const close = useCallback(() => {
      if (closingRef.current) return
      closingRef.current = true
      closers.delete(componentId)
      const hasLowerPage = closers.size > 0

      const dismiss = () => { void Navigation.dismissOverlay(componentId) }
      const dismissAndRelease = () => {
        removeHomeChromeCover(componentId)
        dismiss()
      }

      const pageAnim = Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      })
      Animated.timing(radius, {
        toValue: PAGE_RADIUS,
        duration: CLOSE_DURATION,
        easing: overlayEase,
        useNativeDriver: false,
      }).start()

      // 没有推入页 Chrome 的页面（播放页 / 设置）直接滑出，首页 Chrome 全程在下层
      if (chrome == 'none') {
        pageAnim.start(dismissAndRelease)
        return
      }

      // 下面还有页面：本页 Chrome 保持「收起」，直接露出下层的 Chrome
      if (hasLowerPage) {
        Animated.timing(chromeProgress, {
          toValue: 1,
          duration: CHROME_DURATION,
          easing: overlayEase,
          useNativeDriver: true,
        }).start()
        pageAnim.start(dismissAndRelease)
        return
      }

      // 回到首页：两套 Chrome 用同一条曲线回到首页位置，再交接给首页 Chrome
      pageAnim.start()
      Animated.timing(chromeProgress, {
        toValue: 0,
        duration: CHROME_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start(() => {
        removeHomeChromeCover(componentId)
        setTimeout(dismiss, HANDOFF_DELAY)
      })
    }, [chromeProgress, componentId, progress, radius])

    useEffect(() => {
      closers.set(componentId, close)
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start()
      Animated.timing(radius, {
        toValue: 0,
        duration: OPEN_DURATION,
        easing: overlayEase,
        useNativeDriver: false,
      }).start()
      Animated.timing(chromeProgress, {
        toValue: 1,
        duration: CHROME_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start()

      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        close()
        return true
      })
      return () => {
        sub.remove()
        closers.delete(componentId)
        removeHomeChromeCover(componentId)
      }
    }, [chromeProgress, close, componentId, progress, radius])

    const pan = useMemo(() => PanResponder.create({
      // 横向推入页在 capture 阶段接管右滑，避免被列表的水平手势吃掉；
      // 纵向播放页走冒泡阶段，让歌词列表 / 进度条等可滚动子视图优先处理，
      // 空白区域和封面上的下拉再交给页面收起，做到「任意位置都能下拉」。
      onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
        if (closingRef.current || isVertical) return false
        return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
      },
      onMoveShouldSetPanResponder: (_evt, gesture) => {
        if (closingRef.current || !isVertical) return false
        return gesture.dy > 10 && gesture.dy > Math.abs(gesture.dx) * 1.4
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_evt, gesture) => {
        const delta = isVertical ? gesture.dy : gesture.dx
        const size = isVertical ? height : width
        const next = Math.max(0, Math.min(1, 1 - delta / size))
        progress.setValue(next)
        chromeProgress.setValue(next)
        radius.setValue(PAGE_RADIUS * (1 - next))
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
        Animated.timing(radius, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start()
        Animated.spring(chromeProgress, {
          toValue: 1,
          useNativeDriver: true,
          damping: 20,
          stiffness: 240,
          mass: 0.9,
        }).start()
      },
    }), [chromeProgress, close, height, isVertical, progress, radius, width])

    const transform = isVertical
      ? [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
        ]
      : [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) }]

    return (
      <View style={styles.root} {...pan.panHandlers}>
        <Animated.View style={[styles.content, { transform }]}>
          {/* 圆角单独一层：progress 走 native driver，borderRadius 只能 JS 驱动 */}
          <Animated.View style={{ flex: 1, borderRadius: radius, overflow: 'hidden' }}>
            <OverlayProgressContext.Provider value={progress}>
              <Component {...props} />
            </OverlayProgressContext.Provider>
          </Animated.View>
        </Animated.View>
        {chrome != 'none'
          ? (
              <FloatingChrome
                progress={chromeProgress}
                activeId={activeId}
                onChange={id => { setNavActiveId(id as Parameters<typeof setNavActiveId>[0]) }}
                showMini
                showTabbar={chrome == 'both'}
                miniIsHome={false}
                interactiveTabbar={false}
                // 页面 Chrome 完成布局后才卸载首页 Chrome，避免出现底部空白帧
                onLayout={() => {
                  if (!closingRef.current) addHomeChromeCover(componentId)
                }}
              />
            )
          : null}
      </View>
    )
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
  },
})
