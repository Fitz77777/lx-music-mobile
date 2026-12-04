import { useMemo } from 'react'
import { PanResponder, ScrollView, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSText from '@/components/ios/Text'
import { closeOverlay } from '@/navigation/overlayTransition'
import Basic from '@/screens/Home/Views/Setting/settings/Basic'
import Network from '@/screens/Home/Views/Setting/settings/Network'
import Player from '@/screens/Home/Views/Setting/settings/Player'
import Account from '@/screens/Home/Views/Setting/settings/Account'
import LyricDesktop from '@/screens/Home/Views/Setting/settings/LyricDesktop'
import Search from '@/screens/Home/Views/Setting/settings/Search'
import List from '@/screens/Home/Views/Setting/settings/List'
import Sync from '@/screens/Home/Views/Setting/settings/Sync'
import Backup from '@/screens/Home/Views/Setting/settings/Backup'
import Other from '@/screens/Home/Views/Setting/settings/Other'
import Version from '@/screens/Home/Views/Setting/settings/Version'
import About from '@/screens/Home/Views/Setting/settings/About'
import type { SettingScreenIds } from '@/screens/Home/Views/Setting/Main'
import { findIOSSettingSection } from '@/screens/Home/Views/Setting/iosSections'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useI18n } from '@/lang'

interface Props {
  componentId: string
  id: SettingScreenIds
}

const SettingContent = ({ id }: { id: SettingScreenIds }) => {
  switch (id) {
    case 'player': return <Player />
    case 'account': return <Account />
    case 'lyric_desktop': return <LyricDesktop />
    case 'search': return <Search />
    case 'list': return <List />
    case 'sync': return <Sync />
    case 'backup': return <Backup />
    case 'other': return <Other />
    case 'version': return <Version />
    case 'about': return <About />
    case 'network': return <Network />
    case 'basic':
    default: return <Basic />
  }
}

/**
 * iOS 设置二级页：不显示标题和返回按钮，靠右滑手势返回。
 * 原生返回手势在隐藏导航栏时容易被列表的竖向滚动抢走（滑起来很生涩），
 * 这里自己接管右滑：横向位移明显时才拦截，竖向滚动不受影响。
 */
export default ({ componentId, id }: Props) => {
  const { colors, solidBackground, isDark } = useIOSTheme()
  const pageBackground = solidBackground ? (isDark ? '#000000' : '#FFFFFF') : colors.canvas
  const insets = useSafeAreaInsets()
  const t = useI18n()
  const section = findIOSSettingSection(id)

  // 二级设置页的右滑返回：优先由 overlay 转场处理，这里作为列表内手势的兜底
  const backPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dx > 70 || gesture.vx > 0.5) closeOverlay(componentId)
    },
  }), [componentId])

  return (
    <View style={{ flex: 1 }}>
      <IOSBackdrop />
      <View
        style={{ flex: 1, backgroundColor: pageBackground }}

      >
        <View style={{ flex: 1, backgroundColor: pageBackground }}>
          <ScrollView
            contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + 40 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets
            contentInsetAdjustmentBehavior="never"
            {...backPan.panHandlers}
          >
            <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 14 }}>
              <IOSText size={28} weight="700" numberOfLines={1} style={{ letterSpacing: -0.4 }}>
                {section ? t(section.titleKey) : ''}
              </IOSText>
            </View>
            <SettingContent id={id} />
          </ScrollView>
        </View>
      </View>
    </View>
  )
}
