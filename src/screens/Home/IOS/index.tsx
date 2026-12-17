import { useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, PanResponder, Platform, SafeAreaView, View, useWindowDimensions } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import SizeView from '@/components/SizeView'
import StatusBar from '@/components/common/StatusBar'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { FLOATING_CHROME_HEIGHT } from '@/components/player/FloatingChrome'
import ErrorBoundary from '@/components/common/ErrorBoundary'
import PageStack from '@/navigation/PageStack'
import { isPageDragLocked } from '@/navigation/pageDragLock'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import {
  cancelSettingsSwipe,
  closeSettings,
  isSettingsClosing,
  settingsSwipeProgress,
} from '@/navigation/settingsSwipe'
import Main from '../Vertical/Main'

/** 右滑超过这个比例就收起设置页 */
const DISMISS_RATIO = 0.28
const DISMISS_VELOCITY = 0.4

/**
 * iOS 26 主页外壳：环境渐变背景 + 大标题 + 内容分页 + 悬浮迷你播放器 + 悬浮标签栏。
 * 页面内容复用 Vertical/Main 的懒加载分页逻辑；推入页和底部 Chrome 由 PageStack
 * 渲染在同一个窗口里，Chrome 只有一个实例，页面打开时只改变它背后的内容。
 */
export default () => {
  const activeId = useNavActiveId()
  const { colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const statusBarHeight = useStatusbarHeight()
  const { width } = useWindowDimensions()
  // iPad 无论当前是平板外壳还是窗口缩窄后回退的手机外壳，都使用实测安全区避开状态栏；
  // 多任务/自由调整窗口大小下 RN 的 SafeAreaView 可能返回 0。
  const isIPad = Platform.OS == 'ios' && Platform.isPad
  // 设置页是推入式全屏页 / 设置标签页，隐藏底部标签栏与迷你播放器
  const showBottomOverlay = activeId != 'nav_setting'

  // 冷启动时整页淡入：启动图会先铺同色底，内容淡入而不是「啪」地一次画出来
  const introAnim = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(introAnim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [introAnim])

  const settingsActive = activeId == 'nav_setting'
  const settingsActiveRef = useRef(settingsActive)
  settingsActiveRef.current = settingsActive

  // 设置页右滑返回：整页跟着手指走，松手后滑出或弹回。
  // 只在设置页生效，纵向滚动不受影响。
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      if (!settingsActiveRef.current || isSettingsClosing() || isPageDragLocked()) return false
      return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_evt, gesture) => {
      if (!settingsActiveRef.current) return
      settingsSwipeProgress.setValue(Math.max(0, Math.min(1, gesture.dx / width)))
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (!settingsActiveRef.current) return
      if (gesture.dx > width * DISMISS_RATIO || gesture.vx > DISMISS_VELOCITY) closeSettings()
      else cancelSettingsSwipe()
    },
    onPanResponderTerminate: () => {
      if (settingsActiveRef.current) cancelSettingsSwipe()
    },
  }), [width])

  return (
    <ErrorBoundary>
    <View style={{ flex: 1, backgroundColor: colors.solidBackground }}>
      <IOSBackdrop />
      <StatusBar />
      <SizeView />
      <Animated.View style={{ flex: 1, opacity: introAnim }}>
        <View style={{ flex: 1 }} {...pan.panHandlers}>
          {/* 顶部安全区固定占位：设置页的标题栏画在页面内部，进出设置时不再改变内容区高度 */}
          {
            Platform.OS == 'ios' && !isIPad
              ? <SafeAreaView style={{ backgroundColor: 'transparent' }} />
              : <View style={{ height: Platform.OS == 'ios' ? insets.top : statusBarHeight }} />
          }
          <View style={{ flex: 1 }}>
            <BottomOverlayInsetProvider value={showBottomOverlay ? FLOATING_CHROME_HEIGHT : insets.bottom}>
              <Main />
            </BottomOverlayInsetProvider>
          </View>
        </View>
        <PageStack />
      </Animated.View>
      <IOSToast bottomOffset={168} />
    </View>
    </ErrorBoundary>
  )
}
