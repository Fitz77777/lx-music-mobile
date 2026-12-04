import { Platform, SafeAreaView, View } from 'react-native'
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
import Main from '../Vertical/Main'
import Header from './Header'

/**
 * iOS 26 主页外壳：环境渐变背景 + 大标题 + 内容分页 + 悬浮迷你播放器 + 悬浮标签栏。
 * 页面内容复用 Vertical/Main 的懒加载分页逻辑；推入页和底部 Chrome 由 PageStack
 * 渲染在同一个窗口里，Chrome 只有一个实例，页面打开时只改变它背后的内容。
 */
export default () => {
  const activeId = useNavActiveId()
  const { colors, solidBackground } = useIOSTheme()
  const statusBarHeight = useStatusbarHeight()
  const insets = useSafeAreaInsets()
  // 设置页是推入式全屏页 / 设置标签页，隐藏底部标签栏与迷你播放器
  const showBottomOverlay = activeId != 'nav_setting'

  return (
    <View style={{ flex: 1, backgroundColor: solidBackground ? colors.solidBackground : colors.stageA }}>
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
      <PageStack />
      <IOSToast bottomOffset={168} />
    </View>
  )
}
