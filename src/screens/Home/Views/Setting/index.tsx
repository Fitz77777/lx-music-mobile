import { memo, useMemo } from 'react'
import { PanResponder, ScrollView, View } from 'react-native'

import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { IOSListRow, IOSListSection, IOSText } from '@/components/ios'
import { setNavActiveId } from '@/core/common'
import { pushSettingScreen } from '@/navigation/navigation'
import { getIOSSettingGroups, type IOSSettingSection } from './iosSections'
import { useAccounts } from '@/store/account'
import { supportedAccountSources } from '@/utils/musicSdk/account'
import SettingsIcon from './components/SettingsIcon'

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
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const bottomInset = useIOSHomeBottomInset()
  const groups = useMemo(getIOSSettingGroups, [])
  const accounts = useAccounts()
  const accountStatus = useMemo(() => {
    const logged = supportedAccountSources
      .map(source => ({ source, account: accounts[source] }))
      .filter(item => item.account)
    if (!logged.length) {
      return { text: t('account_status_not_logged_in'), loggedIn: false }
    }
    const first = logged[0]
    const nickname = first.account?.nickname?.trim() ?? ''
    const name = nickname.length > 0
      ? nickname
      : t('account_status_logged_in')
    return { text: name, loggedIn: true }
  }, [accounts, t])

  const handlePress = (section: IOSSettingSection) => {
    pushSettingScreen(section.id)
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
        style={{ flex: 1, backgroundColor: colors.solidBackground }}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 + bottomInset }}
        contentInsetAdjustmentBehavior="automatic"
      >
      {
        groups.map(group => (
          <IOSListSection key={group.titleKey} title={t(group.titleKey)}>
            {
              group.items.map(section => {
                const isAccount = section.id == 'account'
                return (
                  <IOSListRow
                    key={section.id}
                    title={t(section.titleKey)}
                    leading={isAccount ? undefined : <IconTile section={section} />}
                    trailing={isAccount
                      ? (
                          <IOSText
                            variant="callout"
                            color={accountStatus.loggedIn ? colors.secondaryLabel : accent}
                            numberOfLines={1}
                            style={{ maxWidth: 150 }}
                          >{accountStatus.text}</IOSText>
                        )
                      : undefined}
                    accessory="chevron"
                    minHeight={52}
                    onPress={() => { handlePress(section) }}
                  />
                )
              })
            }
          </IOSListSection>
        ))
        }
      </ScrollView>
    </View>
  )
}
