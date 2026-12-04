import { memo, useCallback, useRef, useState } from 'react'
import { View, type View as ViewType } from 'react-native'

import Section from '../../components/Section'
import IOSPopover, { type IOSPopoverItem } from '@/components/ios/Popover'
import IOSListRow from '@/components/ios/ListRow'
import IOSText from '@/components/ios/Text'
import LoginModal from '@/components/Account/LoginModal'
import { useAccounts } from '@/store/account'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { logoutAccount, refreshAccount } from '@/core/account'

/**
 * 账号管理：聚合所有支持的音源账号。
 *
 * 不再展示头像/图标，每行与普通设置项同高；未登录时右侧显示强调色的「未登录」，
 * 点击行直接打开该音源的登录面板；已登录时右侧显示昵称，点击行弹出刷新/退出菜单。
 */
export default memo(() => {
  const t = useI18n()
  const accounts = useAccounts()
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const [checking, setChecking] = useState<LX.OnlineSource | null>(null)

  const handleRefresh = useCallback(async(source: LX.OnlineSource) => {
    setChecking(source)
    try {
      const account = await refreshAccount(source)
      toast(account ? t('account_status_logged_in') : t('account_status_expired'))
    } catch {
      toast(t('account_check_failed'))
    } finally {
      setChecking(null)
    }
  }, [t])

  const handleLogout = useCallback(async(source: LX.OnlineSource) => {
    await logoutAccount(source)
    toast(t('account_status_not_logged_in'))
  }, [t])

  return (
    <>
      <Section>
        {
          supportedAccountSources.map(source => (
            <AccountRow
              key={source}
              source={source}
              account={accounts[source]}
              checking={checking == source}
              onLogin={() => { setLoginSource(source) }}
              onRefresh={() => { void handleRefresh(source) }}
              onLogout={() => { void handleLogout(source) }}
            />
          ))
        }
      </Section>
      <LoginModal
        visible={loginSource != null}
        source={loginSource}
        onClose={() => { setLoginSource(null) }}
        onLoggedIn={() => { setLoginSource(null) }}
      />
    </>
  )
})

const AccountRow = memo(({
  source,
  account,
  checking,
  onLogin,
  onRefresh,
  onLogout,
}: {
  source: LX.OnlineSource
  account?: LX.Account.Info
  checking: boolean
  onLogin: () => void
  onRefresh: () => void
  onLogout: () => void
}) => {
  const t = useI18n()
  const { colors, accent } = useIOSTheme()
  const [menuVisible, setMenuVisible] = useState(false)
  const anchorRef = useRef<ViewType>(null)
  const api = getAccountApi(source)
  const nickname = account?.nickname?.trim() ?? ''

  const items: IOSPopoverItem[] = [
    { key: 'refresh', label: t('account_refresh_status'), icon: 'available_updates' },
    { key: 'logout', label: t('account_logout'), icon: 'exit2' },
  ]

  const handleSelect = (key: string) => {
    setMenuVisible(false)
    if (key == 'refresh') onRefresh()
    else if (key == 'logout') onLogout()
  }

  return (
    <View ref={anchorRef} collapsable={false}>
      <IOSListRow
        title={api?.name ?? source}
        showSeparator={false}
        accessory="chevron"
        minHeight={52}
        onPress={() => {
          if (account) setMenuVisible(true)
          else onLogin()
        }}
        trailing={account
          ? (
              <IOSText
                variant="callout"
                color={colors.secondaryLabel}
                numberOfLines={1}
                style={{ maxWidth: 150 }}
              >
                {checking ? t('account_login_loading') : (nickname.length > 0 ? nickname : t('account_status_logged_in'))}
              </IOSText>
            )
          : (
              <IOSText variant="callout" color={accent} numberOfLines={1}>
                {t('account_status_not_logged_in')}
              </IOSText>
            )}
      />
      <IOSPopover
        visible={menuVisible}
        onClose={() => { setMenuVisible(false) }}
        anchorRef={anchorRef}
        items={items}
        onSelect={handleSelect}
        variant="context"
        minWidth={190}
      />
    </View>
  )
})
