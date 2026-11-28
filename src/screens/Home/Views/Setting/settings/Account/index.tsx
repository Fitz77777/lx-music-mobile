import { memo, useState } from 'react'
import { View } from 'react-native'

import Section from '../../components/Section'
import SubTitle from '../../components/SubTitle'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import Image from '@/components/common/Image'
import LoginModal from '@/components/Account/LoginModal'
import { useAccounts } from '@/store/account'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle, toast } from '@/utils/tools'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { logoutAccount, refreshAccount } from '@/core/account'

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const accounts = useAccounts()
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const [checking, setChecking] = useState<LX.OnlineSource | null>(null)

  const handleRefresh = async(source: LX.OnlineSource) => {
    setChecking(source)
    try {
      const account = await refreshAccount(source)
      toast(account ? t('account_status_logged_in') : t('account_status_expired'))
    } finally {
      setChecking(null)
    }
  }

  const handleLogout = async(source: LX.OnlineSource) => {
    await logoutAccount(source)
    toast(t('account_status_not_logged_in'))
  }

  return (
    <Section title={t('setting_account')}>
      <SubTitle title={t('account_management')}>
        <View>
          {
            supportedAccountSources.map(source => {
              const api = getAccountApi(source)
              const account = accounts[source]
              return (
                <View key={source} style={[styles.row, { borderBottomColor: theme['c-border-background'] }]}>
                  {
                    account?.avatar
                      ? <Image url={account.avatar} style={styles.avatar} />
                      : (
                          <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: theme['c-primary-light-900-alpha-200'] }]}>
                            <Text size={16} color={theme['c-primary']}>{(account?.nickname ? account.nickname : (api?.name ?? source)).slice(0, 1)}</Text>
                          </View>
                        )
                  }
                  <View style={styles.info}>
                    <Text size={15}>{api?.name ?? source}</Text>
                    <Text size={12} color={account ? theme['c-primary'] : theme['c-font-label']} style={styles.status}>
                      {account
                        ? `${t('account_status_logged_in')}${account.nickname ? ` · ${account.nickname}` : ''}`
                        : t('account_status_not_logged_in')}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    {
                      account
                        ? (
                            <>
                              <Button disabled={checking == source} onPress={() => { void handleRefresh(source) }}>
                                <View style={[styles.btn, { borderColor: theme['c-border-background'] }]}>
                                  <Text size={13}>{t('account_refresh_status')}</Text>
                                </View>
                              </Button>
                              <Button onPress={() => { void handleLogout(source) }}>
                                <View style={[styles.btn, { borderColor: theme['c-border-background'] }]}>
                                  <Text size={13}>{t('account_logout')}</Text>
                                </View>
                              </Button>
                            </>
                          )
                        : (
                            <Button onPress={() => { setLoginSource(source) }}>
                              <View style={[styles.btn, { borderColor: theme['c-primary'] }]}>
                                <Text size={13} color={theme['c-primary']}>{t('account_login')}</Text>
                              </View>
                            </Button>
                          )
                    }
                  </View>
                </View>
              )
            })
          }
        </View>
      </SubTitle>
      <LoginModal
        visible={loginSource != null}
        source={loginSource}
        onClose={() => { setLoginSource(null) }}
        onLoggedIn={() => { setLoginSource(null) }}
      />
    </Section>
  )
})

const styles = createStyle({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    marginRight: 12,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  status: {
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
})
