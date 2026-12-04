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
import { useNavActiveId } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'

/** 底层主页面的景深进度：0 = 正常，1 = 被推入页覆盖（native driver，负责缩放/位移/压暗） */
export const overlayUnderlay = new Animated.Value(0)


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
/** 原型 .page 的圆角（62）：推入页在滑动/下拉时是一张圆角卡片 */
const PAGE_RADIUS = 62
const DISMISS_DISTANCE = 95
/** 原型 --ease: cubic-bezier(.32,.72,0,1) */
const overlayEase = Easing.bezier(0.32, 0.72, 0, 1)

/**
 * 把 RNN push 页改成 overlay 页，由 JS 控制整段转场：
 * - 横向：页面从右侧滑入，主页面同步缩小/左移/压暗，右滑 1:1 跟手返回
 * - 纵向（播放页）：页面从底部滑入，顶部区域下拉 1:1 位移并微缩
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
    // 迷你播放器/标签栏单独用一条 500ms 的曲线，避免和页面 420ms 完全同步而显得生硬
    const chromeProgress = useRef(new Animated.Value(0)).current
    // 推入页 chrome 的透明度：与首页 chrome 交叉淡化，避免底部栏颜色硬切
    const chromeReveal = useRef(new Animated.Value(0)).current
    const closingRef = useRef(false)
    const isVertical = mode == 'vertical'

    const close = useCallback(() => {
      if (closingRef.current) return
      closingRef.current = true
      closers.delete(componentId)
      if (chrome == 'none') {
        Animated.timing(progress, {
          toValue: 0,
          duration: CLOSE_DURATION,
          easing: overlayEase,
          useNativeDriver: true,
        }).start(() => {
          void Navigation.dismissOverlay(componentId)
        })
      } else {
        Animated.timing(progress, {
          toValue: 0,
          duration: CLOSE_DURATION,
          easing: overlayEase,
          useNativeDriver: true,
        }).start()
        // 先把底部栏滑回首页位置，再淡出推入页的 chrome，由首页 chrome 接手；
        // 页面此时已经移出屏幕，所以不会露出空白或颜色硬切。
        Animated.sequence([
          Animated.timing(chromeProgress, {
            toValue: 0,
            duration: CLOSE_DURATION,
            easing: overlayEase,
            useNativeDriver: true,
          }),
          Animated.timing(chromeReveal, {
            toValue: 0,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]).start(() => {
          void Navigation.dismissOverlay(componentId)
        })
      }
      Animated.timing(radius, {
        toValue: PAGE_RADIUS,
        duration: CLOSE_DURATION,
        easing: overlayEase,
        useNativeDriver: false,
      }).start()
      if (closers.size == 0) {
        Animated.timing(overlayUnderlay, {
          toValue: 0,
          duration: CLOSE_DURATION,
          easing: overlayEase,
          useNativeDriver: true,
        }).start()
      }
    }, [chromeProgress, chromeReveal, componentId, progress, radius])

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
      Animated.timing(overlayUnderlay, {
        toValue: 1,
        duration: OPEN_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start()

      Animated.timing(chromeProgress, {
        toValue: 1,
        duration: CHROME_DURATION,
        easing: overlayEase,
        useNativeDriver: true,
      }).start()
      // 首页 chrome 在底下，推入页 chrome 在前 260ms 淡入，颜色变化被交叉淡化
      Animated.timing(chromeReveal, {
        toValue: 1,
        duration: 260,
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
        if (!closingRef.current && closers.size == 0) {
          overlayUnderlay.setValue(0)
        }
      }
    }, [chromeProgress, chromeReveal, close, componentId, progress, radius])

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
        overlayUnderlay.setValue(next)
        chromeProgress.setValue(next)
        chromeReveal.setValue(1)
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
        Animated.spring(overlayUnderlay, {
          toValue: 1,
          useNativeDriver: true,
          damping: 20,
          stiffness: 240,
          mass: 0.9,
        }).start()

        Animated.spring(chromeProgress, {
          toValue: 1,
          useNativeDriver: true,
          damping: 20,
          stiffness: 240,
          mass: 0.9,
        }).start()
      },
    }), [chromeProgress, chromeReveal, close, height, isVertical, progress, radius, width])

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
                reveal={chromeReveal}
                activeId={activeId}
                onChange={id => { setNavActiveId(id as Parameters<typeof setNavActiveId>[0]) }}
                showMini
                showTabbar={chrome == 'both'}
                miniIsHome={false}
                interactiveTabbar={false}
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
