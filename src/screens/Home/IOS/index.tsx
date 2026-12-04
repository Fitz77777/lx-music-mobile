import { Animated, Platform, SafeAreaView, View } from 'react-native'
import { useSyncExternalStore } from 'react'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import SizeView from '@/components/SizeView'
import StatusBar from '@/components/common/StatusBar'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import FloatingChrome, { FLOATING_CHROME_HEIGHT } from '@/components/player/FloatingChrome'
import { getHomeChromeCovered, subscribeHomeChromeCovered } from '@/components/player/chromeVisibility'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import Main from '../Vertical/Main'
import Header from './Header'
import type { InitState } from '@/store/common/state'

/** 首页 Chrome 始终处于展开状态；推入时会整体卸载，不需要动画进度 */
const homeChromeProgress = new Animated.Value(0)

/**
 * iOS 26 主页外壳：环境渐变背景 + 大标题 + 内容分页 + 悬浮迷你播放器 + 悬浮标签栏。
 * 页面内容复用 Vertical/Main 的懒加载分页逻辑；迷你播放器与标签栏覆盖在内容之上，
 * 内容可以滚到玻璃层下面，让液态玻璃有可折射的内容。
 *
 * 推入页会渲染自己的 Chrome（位于页面窗口、在首页 Chrome 之上）。只要推入页 Chrome
 * 还在，就卸载首页 Chrome，确保任何时候只有一套玻璃可见，避免两层叠加导致的「重绘」。
 */
export default () => {
  const activeId = useNavActiveId()
  const covered = useSyncExternalStore(subscribeHomeChromeCovered, getHomeChromeCovered)
  const { colors } = useIOSTheme()
  const statusBarHeight = useStatusbarHeight()
  const insets = useSafeAreaInsets()
  // 设置页是推入式全屏页 / 设置标签页，隐藏底部标签栏与迷你播放器
  const showBottomOverlay = activeId != 'nav_setting'

  const handleChange = (id: string) => {
    setNavActiveId(id as InitState['navActiveId'])
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.stageA }}>
      <IOSBackdrop />
      <StatusBar />
      <SizeView />
      <View style={{ flex: 1 }}>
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
          <BottomOverlayInsetProvider value={showBottomOverlay ? FLOATING_CHROME_HEIGHT : insets.bottom}>
            <Main />
          </BottomOverlayInsetProvider>
        </View>
      </View>
      <FloatingChrome
        progress={homeChromeProgress}
        activeId={activeId}
        onChange={handleChange}
        showTabbar={showBottomOverlay}
        showMini={showBottomOverlay}
        miniIsHome
        interactiveTabbar
        covered={covered}
      />
      <IOSToast bottomOffset={168} />
    </View>
  )
}
