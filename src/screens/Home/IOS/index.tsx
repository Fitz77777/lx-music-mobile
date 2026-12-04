import { Animated, Platform, SafeAreaView, StyleSheet, View } from 'react-native'
import { useState } from 'react'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import SizeView from '@/components/SizeView'
import StatusBar from '@/components/common/StatusBar'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { overlayUnderlay, overlayUnderlayRadius } from '@/navigation/overlayTransition'
import FloatingChrome from '@/components/player/FloatingChrome'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import Main from '../Vertical/Main'
import Header from './Header'
import type { InitState } from '@/store/common/state'

/**
 * iOS 26 主页外壳：环境渐变背景 + 大标题 + 内容分页 + 悬浮迷你播放器 + 悬浮标签栏。
 * 页面内容复用 Vertical/Main 的懒加载分页逻辑；迷你播放器与标签栏覆盖在内容之上，
 * 内容可以滚到玻璃层下面，让液态玻璃有可折射的内容。
 */
export default () => {
  const activeId = useNavActiveId()
  const { colors } = useIOSTheme()
  const statusBarHeight = useStatusbarHeight()
  const insets = useSafeAreaInsets()
  // 迷你播放器 + 标签栏的实际高度（含安全区），页面内浮层需要往上抬这么多
  const [overlayHeight, setOverlayHeight] = useState(0)
  // 设置页是推入式全屏页，隐藏底部标签栏与迷你播放器
  const showBottomOverlay = activeId != 'nav_setting'

  const handleChange = (id: string) => {
    setNavActiveId(id as InitState['navActiveId'])
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.stageA }}>
      <IOSBackdrop />
      <StatusBar />
      <SizeView />
      <Animated.View style={{
        flex: 1,
        overflow: 'hidden',
        borderRadius: overlayUnderlayRadius.interpolate({ inputRange: [0, 1], outputRange: [0, 24] }),
      }}>
        <Animated.View style={{
          flex: 1,
          transform: [
            { scale: overlayUnderlay.interpolate({ inputRange: [0, 1], outputRange: [1, 0.945] }) },
            { translateX: overlayUnderlay.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
          ],
        }}>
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
          <View style={{ flex: 1 }}>
            <BottomOverlayInsetProvider value={showBottomOverlay ? overlayHeight : insets.bottom}>
              <Main />
            </BottomOverlayInsetProvider>
          </View>
          {/* 推入页打开时主页面压暗，形成景深 */}
          <Animated.View
            pointerEvents="none"
            style={{
              ...StyleSheet.absoluteFillObject,
              backgroundColor: '#000000',
              opacity: overlayUnderlay.interpolate({ inputRange: [0, 1], outputRange: [0, 0.05] }),
            }}
          />
        </Animated.View>
      </Animated.View>
      <FloatingChrome
        progress={overlayUnderlay}
        activeId={activeId}
        onChange={handleChange}
        showTabbar={showBottomOverlay}
        showMini={showBottomOverlay}
        miniIsHome
        interactiveTabbar
        onLayout={e => { setOverlayHeight(e.nativeEvent.layout.height) }}
      />
      <IOSToast bottomOffset={168} />
    </View>
  )
}
