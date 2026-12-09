import { memo, useMemo } from 'react'
import { Animated, ScrollView, View, useWindowDimensions } from 'react-native'

import { useI18n } from '@/lang'
import { useIsPad } from '@/utils/hooks'
import PadSettings from './Pad'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { IOSListRow, IOSListSection } from '@/components/ios'
import { pushSettingScreen } from '@/navigation/navigation'
import { getIOSSettingGroups, type IOSSettingSection } from './iosSections'
import SettingsIcon from './components/SettingsIcon'
import AccentRow from './components/AccentRow'
import SelectRow, { type SelectRowOption } from './components/SelectRow'
import { useSettingValue } from '@/store/setting/hook'
import { setThemeMode, type ThemeMode } from '@/core/theme'
import { settingsSwipeProgress } from '@/navigation/settingsSwipe'
import Header from '../../IOS/Header'

export type { SettingScreenIds } from './Main'

const IconTile = memo(({ section }: { section: IOSSettingSection }) => {
  const { accent } = useIOSTheme()
  // 参考图：设置项统一使用强调色线性图标，不再用彩色圆角底
  return (
    <View style={{
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <SettingsIcon name={section.icon} size={22} color={accent} />
    </View>
  )
})

/**
 * iOS 设置首页：系统设置风格的分组列表。
 * 点击后推入原生二级页；二级页不显示原生导航栏（无返回按钮和标题）。
 */
export default () => {
  const isPad = useIsPad()
  const t = useI18n()
  const { colors } = useIOSTheme()
  const bottomInset = useIOSHomeBottomInset()
  const { width } = useWindowDimensions()
  // 右滑返回：整页（含标题栏）跟着手指走，下方「我的」保持不动
  const translateX = settingsSwipeProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width],
    extrapolate: 'clamp',
  })
  const groups = useMemo(getIOSSettingGroups, [])
  const themeMode = useSettingValue('theme.mode')
  const modeOptions = useMemo<SelectRowOption[]>(() => [
    { value: 'system', label: t('appearance_system') },
    { value: 'light', label: t('appearance_light') },
    { value: 'dark', label: t('appearance_dark') },
  ], [t])

  const handlePress = (section: IOSSettingSection) => {
    pushSettingScreen(section.id)
  }

  // 平板：左侧分类栏 + 右侧就地展开（原型 .settings），不再推入二级页
  if (isPad) return <PadSettings />

  return (
    <Animated.View style={{ flex: 1, backgroundColor: colors.solidBackground, transform: [{ translateX }] }}>
      {/* 大标题栏放在设置页内部，进出设置时「我的」页不会被它改变布局高度 */}
      <Header />
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.solidBackground }}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 + bottomInset }}
        contentInsetAdjustmentBehavior="automatic"
      >
      <IOSListSection first title={t('setting_appearance')}>
        <SelectRow
          label={t('appearance_mode')}
          value={themeMode}
          options={modeOptions}
          onSelect={value => { setThemeMode(value as ThemeMode) }}
        />
        <AccentRow />
      </IOSListSection>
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
    </Animated.View>
  )
}
