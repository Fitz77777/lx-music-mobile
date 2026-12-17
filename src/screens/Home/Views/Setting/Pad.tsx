import { useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import IOSText from '@/components/ios/Text'
import Main, { type MainType } from './Main'
import { getIOSSettingGroups, type IOSSettingSection } from './iosSections'
import SettingsIcon from './components/SettingsIcon'
import { SettingFlatContext } from './components/flat'

/**
 * 平板设置（原型 tablet.html `.settings`）：左侧分类栏 + 右侧就地展开的内容，
 * 没有二级页与返回按钮。两侧都不铺面板底色，直接落在页面背景上。
 */
export default () => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const bottomInset = useIOSHomeBottomInset()
  const mainRef = useRef<MainType>(null)
  const groups = useMemo(() => getIOSSettingGroups().map((group, index) => (
    index == 0
      ? {
          ...group,
          items: [
            { id: 'appearance' as const, titleKey: 'setting_appearance' as const, icon: 'appearance' as const },
            ...group.items,
          ],
        }
      : group
  )), [])
  const [activeId, setActiveId] = useState(() => global.lx.settingActiveId || groups[0].items[0].id)

  const handlePress = (item: IOSSettingSection) => {
    setActiveId(item.id)
    global.lx.settingActiveId = item.id
    mainRef.current?.setActiveId(item.id)
  }

  const renderRow = (item: IOSSettingSection) => {
    const active = item.id == activeId
    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => { handlePress(item) }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 40,
          paddingHorizontal: 10,
          borderRadius: 12,
          backgroundColor: active
            ? colors.quaternaryFill
            : pressed ? colors.secondaryFill : 'transparent',
        })}
      >
        <SettingsIcon name={item.icon} size={17} color={active ? accent : colors.secondaryLabel} />
        <IOSText
          size={12.5}
          weight={active ? '700' : '600'}
          color={active ? accent : colors.secondaryLabel}
          numberOfLines={1}
          style={{ flex: 1 }}
        >{t(item.titleKey)}</IOSText>
      </Pressable>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.solidBackground }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 6, paddingBottom: 14 }}>
        <IOSText size={38} weight="700" style={{ letterSpacing: -0.8 }}>{t('nav_setting')}</IOSText>
      </View>
      <View style={{
        flex: 1,
        flexDirection: 'row',
        gap: 20,
        paddingHorizontal: 24,
        paddingBottom: 16,
      }}>
        {/* 左侧分类：不铺面板底色，只保留列表本身 */}
        <View style={{ width: 226 }}>
          <ScrollView
            contentContainerStyle={{ padding: 8, paddingBottom: bottomInset + 16 }}
            showsVerticalScrollIndicator={false}
          >
            {
              groups.map((group, index) => (
                <View key={group.titleKey}>
                  <IOSText
                    size={10}
                    weight="700"
                    color={colors.tertiaryLabel}
                    style={{
                      paddingHorizontal: 10,
                      paddingTop: index == 0 ? 4 : 14,
                      paddingBottom: 6,
                      letterSpacing: 0.6,
                    }}
                  >{t(group.titleKey)}</IOSText>
                  <View style={{ gap: 2 }}>
                    {group.items.map(renderRow)}
                  </View>
                </View>
              ))
            }
          </ScrollView>
        </View>

        {/* 右侧内容：同样不铺面板底色 */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <ScrollView
            contentContainerStyle={{ paddingTop: 25, paddingBottom: bottomInset + 12 }}
            keyboardShouldPersistTaps="always"
            showsVerticalScrollIndicator={false}
          >
            {/* 不再重复展示「基本设置」这类分类标题，直接列出菜单项；也不铺白色卡片底 */}
            <SettingFlatContext.Provider value>
              <Main ref={mainRef} />
            </SettingFlatContext.Provider>
          </ScrollView>
        </View>
      </View>
    </View>
  )
}
