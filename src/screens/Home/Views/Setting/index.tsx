import { memo, useMemo } from 'react'
import { PanResponder, ScrollView, View } from 'react-native'
import { Navigation } from 'react-native-navigation'

import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { IOSIcon, IOSListRow, IOSListSection } from '@/components/ios'
import { setNavActiveId } from '@/core/common'
import { getIOSSettingSubpageOptions } from '@/navigation/iosOptions'
import { SETTING_SCREEN } from '@/navigation/screenNames'
import { getIOSSettingGroups, type IOSSettingSection } from './iosSections'

export type { SettingScreenIds } from './Main'

const IconTile = memo(({ section }: { section: IOSSettingSection }) => {
  return (
    <View style={{
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: section.color,
    }}>
      <IOSIcon name={section.icon} size={18} color="#FFFFFF" />
    </View>
  )
})

/**
 * iOS 设置首页：系统设置风格的分组列表。
 * 点击后推入原生二级页；二级页不显示原生导航栏（无返回按钮和标题）。
 */
export default () => {
  const t = useI18n()
  const { colors, solidBackground, isDark } = useIOSTheme()
  const bottomInset = useIOSHomeBottomInset()
  const groups = useMemo(getIOSSettingGroups, [])

  const handlePress = (section: IOSSettingSection) => {
    void Navigation.showOverlay({
      component: {
        name: SETTING_SCREEN,
        passProps: { id: section.id },
        options: getIOSSettingSubpageOptions(),
      },
    })
  }

  // 设置首页是标签页而不是 overlay，单独支持右滑返回「我的」
  const backPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
      return gesture.dx > 12 && gesture.dx > Math.abs(gesture.dy) * 1.4
    },
    onPanResponderRelease: (_evt, gesture) => {
      if (gesture.dx > 70 || gesture.vx > 0.5) setNavActiveId('nav_love')
    },
  }), [])

  return (
    <View style={{ flex: 1 }} {...backPan.panHandlers}>
      <ScrollView
        style={{ flex: 1, backgroundColor: solidBackground ? (isDark ? '#000000' : '#FFFFFF') : colors.canvas }}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 + bottomInset }}
        contentInsetAdjustmentBehavior="automatic"
      >
      {
        groups.map(group => (
          <IOSListSection key={group.titleKey} title={t(group.titleKey)}>
            {
              group.items.map(section => (
                <IOSListRow
                  key={section.id}
                  title={t(section.titleKey)}
                  leading={<IconTile section={section} />}
                  accessory="chevron"
                  minHeight={52}
                  onPress={() => { handlePress(section) }}
                />
              ))
            }
          </IOSListSection>
        ))
        }
      </ScrollView>
    </View>
  )
}
