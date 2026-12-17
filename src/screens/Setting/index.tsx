import { useMemo } from 'react'
import { PanResponder, Pressable, ScrollView, View } from 'react-native'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import IOSBackdrop from '@/components/ios/Backdrop'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import NativeGlass from '@/components/ios/NativeGlass'
import { hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import { closeOverlay } from '@/navigation/overlayTransition'
import { isPageDragLocked } from '@/navigation/pageDragLock'
import Basic from '@/screens/Home/Views/Setting/settings/Basic'
import Appearance from '@/screens/Home/Views/Setting/settings/Appearance'
import Network from '@/screens/Home/Views/Setting/settings/Network'
import Player from '@/screens/Home/Views/Setting/settings/Player'
import Account from '@/screens/Home/Views/Setting/settings/Account'
import Source from '@/screens/Home/Views/Setting/settings/Source'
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
    case 'appearance': return <Appearance />
    case 'account': return <Account />
    case 'source_manage': return <Source />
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
  const { colors, hairline } = useIOSTheme()
  const useNativeGlass = isLiquidGlassSupported && hasNativeGlassView
  const pageBackground = colors.solidBackground
  const insets = useSafeAreaInsets()
  const t = useI18n()
  const section = findIOSSettingSection(id)

  // 二级设置页的右滑返回：优先由 overlay 转场处理，这里作为列表内手势的兜底
  const backPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      if (isPageDragLocked()) return false
      return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dx > 70 || gesture.vx > 0.5) closeOverlay(componentId)
    },
  }), [componentId])

  return (
    <View style={{ flex: 1 }} {...backPan.panHandlers}>
      <IOSBackdrop />
      <View
        style={{ flex: 1, backgroundColor: pageBackground }}

      >
        <View style={{ flex: 1, backgroundColor: pageBackground }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: insets.top + 6,
            paddingBottom: 8,
          }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('back')}
              onPress={() => { closeOverlay(componentId) }}
              hitSlop={8}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                // 原生玻璃时底色透明、不描边，由 NativeGlass 提供材质与边缘
                backgroundColor: useNativeGlass ? 'transparent' : colors.solidCard,
                borderWidth: useNativeGlass ? 0 : hairline,
                borderColor: colors.rowSeparator,
                opacity: pressed ? 0.7 : 1,
                elevation: 2,
              })}
            >
              {useNativeGlass
                ? <NativeGlass effect="regular" cornerRadius={22} />
                : null}
              <IOSIcon name="chevron-left" size={22} color={colors.label} />
            </Pressable>
            <IOSText
              size={19}
              weight="600"
              align="center"
              numberOfLines={1}
              style={{ flex: 1, marginHorizontal: 8 }}
            >{section ? t(section.titleKey) : ''}</IOSText>
            <View style={{ width: 44 }} />
          </View>
          <ScrollView
            contentContainerStyle={{ paddingTop: 4, paddingBottom: insets.bottom + 40 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets
            contentInsetAdjustmentBehavior="never"
          >
            <SettingContent id={id} />
          </ScrollView>
        </View>
      </View>
    </View>
  )
}
