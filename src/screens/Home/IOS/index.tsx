import { Platform, SafeAreaView, View } from 'react-native'
import { useState } from 'react'
import { useI18n } from '@/lang'
import { NAV_MENUS } from '@/config/constant'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { type TabBarItem } from '@/components/ios/TabBar'
import IOSTabBar from '@/components/ios/TabBar'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSToast from '@/components/ios/Toast'
import SizeView from '@/components/SizeView'
import PlayerBar from '@/components/player/PlayerBar'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import Main from '../Vertical/Main'
import Header from './Header'
import type { InitState } from '@/store/common/state'

/**
 * iOS 主页外壳：大标题 + 内容分页 + 浮动播放卡片 + 底部标签栏。
 * 不使用抽屉；页面内容仍复用 Vertical/Main 的懒加载分页逻辑。
 * 顶栏单独放在一个 SafeAreaView 里，内容区一直延伸到屏幕底部，
 * 迷你播放器与标签栏绝对定位覆盖在内容之上，形成沉浸式底栏。
 * 项目没有原生模糊库，底部浮层用不透明背板替代毛玻璃，
 * 避免列表内容从迷你播放器边缘和标签栏下方透出来（底部漏风）。
 */
export default () => {
  const t = useI18n()
  const activeId = useNavActiveId()
  const { colors } = useIOSTheme()
  // 搜索页不属于底部标签，打开时仍高亮「推荐」
  const tabActiveId = activeId == 'nav_search' ? 'nav_recommend' : activeId
  // 首页 drawBehind 状态栏，需要手动避让。
  // Android 用 store 里的状态栏高度；iPhone 交给 RN 的 SafeAreaView（原生 safeAreaInsets），
  // 之前用 RNN 的 constantsSync().statusBarHeight，在部分机型/启动时机上会拿到 0，
  // 大标题就会重新顶进状态栏（iPad 由 Pad 外壳的 SafeAreaView 处理）。
  const statusBarHeight = useStatusbarHeight()
  // 迷你播放器 + 标签栏的实际高度（含安全区），页面内浮层需要往上抬这么多
  const [overlayHeight, setOverlayHeight] = useState(0)

  const items: TabBarItem[] = NAV_MENUS.map(menu => ({
    id: menu.id,
    label: t(menu.id),
    icon: menu.icon,
  }))

  const handleChange = (id: string) => {
    setNavActiveId(id as InitState['navActiveId'])
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <IOSBackdrop />
      <SizeView />
      {
        Platform.OS == 'ios'
          ? (
              <SafeAreaView style={{ backgroundColor: colors.canvas }}>
                <Header />
              </SafeAreaView>
            )
          : (
              <View style={{ backgroundColor: colors.canvas, paddingTop: statusBarHeight }}>
                <Header />
              </View>
            )
      }
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <BottomOverlayInsetProvider value={overlayHeight}>
          <Main />
        </BottomOverlayInsetProvider>
      </View>
      <View
        pointerEvents="box-none"
        onLayout={e => { setOverlayHeight(e.nativeEvent.layout.height) }}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        <PlayerBar isHome />
        <SafeAreaView style={{ backgroundColor: colors.barBackgroundOpaque }}>
          <IOSTabBar items={items} activeId={tabActiveId} onChange={handleChange} />
        </SafeAreaView>
      </View>
      <IOSToast bottomOffset={168} />
    </View>
  )
}
