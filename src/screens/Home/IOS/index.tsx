import { useMemo, useRef } from 'react'
import { Animated, PanResponder, Platform, SafeAreaView, View, useWindowDimensions } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import SizeView from '@/components/SizeView'
import StatusBar from '@/components/common/StatusBar'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { FLOATING_CHROME_HEIGHT } from '@/components/player/FloatingChrome'
import PageStack from '@/navigation/PageStack'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import {
  cancelSettingsSwipe,
  closeSettings,
  isSettingsClosing,
  settingsSwipeProgress,
} from '@/navigation/settingsSwipe'
import Main from '../Vertical/Main'
import Header from './Header'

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
  const statusBarHeight = useStatusbarHeight()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  // 设置页是推入式全屏页 / 设置标签页，隐藏底部标签栏与迷你播放器
  const showBottomOverlay = activeId != 'nav_setting'

  const settingsActive = activeId == 'nav_setting'
  const settingsActiveRef = useRef(settingsActive)
  settingsActiveRef.current = settingsActive

  // 设置页右滑返回：整页跟着手指走，松手后滑出或弹回。
  // 只在设置页生效，纵向滚动不受影响。
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      if (!settingsActiveRef.current || isSettingsClosing()) return false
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

  const translateX = settingsSwipeProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width],
    extrapolate: 'clamp',
  })

  return (
    <View style={{ flex: 1, backgroundColor: colors.solidBackground }}>
      <IOSBackdrop />
      <StatusBar />
      <SizeView />
      <View style={{ flex: 1 }} {...pan.panHandlers}>
        {/* 大标题栏跟着设置页一起位移；内容区整体不动，「我的」才会在滑动时露出来 */}
        <Animated.View style={{ transform: [{ translateX }] }}>
          {
            Platform.OS == 'ios'
              ? (
                  <SafeAreaView style={{ backgroundColor: 'transparent' }}>
                    <Header />
                  </SafeAreaView>
                )
              : (
                  <View style={{ paddingTop: statusBarHeight }}>
                    <Header />
                  </View>
                )
          }
        </Animated.View>
        <View style={{ flex: 1 }}>
          <BottomOverlayInsetProvider value={showBottomOverlay ? FLOATING_CHROME_HEIGHT : insets.bottom}>
            <Main />
          </BottomOverlayInsetProvider>
        </View>
      </View>
      <PageStack />
      <IOSToast bottomOffset={168} />
    </View>
  )
}
