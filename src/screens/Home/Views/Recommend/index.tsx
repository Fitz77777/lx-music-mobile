import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, View } from 'react-native'

import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import { Icon } from '@/components/common/Icon'
import { useAccounts } from '@/store/account'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { getDailyRecommend } from '@/core/account'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { LIST_IDS } from '@/config/constant'
import { useIsPad, useHorizontalMode } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'

const DEFAULT_SOURCE: LX.OnlineSource = 'wy'

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const accounts = useAccounts()
  const isPad = useIsPad()
  const isHorizontal = useHorizontalMode()
  const showSearch = !isPad && !isHorizontal
  const [source, setSource] = useState<LX.OnlineSource>(DEFAULT_SOURCE)
  const [list, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const listRef = useRef<OnlineListType>(null)
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const requestIdRef = useRef(0)

  const load = useCallback(async(force = false) => {
    if (!account) {
      setList([])
      setError('')
      return
    }
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')
    try {
      const result = await getDailyRecommend(source, force)
      if (requestId != requestIdRef.current) return
      setList(result.list)
      listRef.current?.setList(result.list)
      listRef.current?.setStatus('end')
    } catch (err) {
      if (requestId != requestIdRef.current) return
      setList([])
      setError(err instanceof Error && err.message ? err.message : t('recommend_load_failed'))
      listRef.current?.setList([])
      listRef.current?.setStatus('error')
    } finally {
      if (requestId == requestIdRef.current) setLoading(false)
    }
  }, [account, source, t])

  useEffect(() => {
    void load()
  }, [load])

  const handleSourceChange = (next: LX.OnlineSource) => {
    if (next == source) return
    setSource(next)
    setList([])
    setError('')
    listRef.current?.setList([])
    listRef.current?.setStatus('idle')
  }

  const handlePlayList: OnlineListProps['onPlayList'] = (index) => {
    if (!list.length) return
    const listId = `recommend__${source}`
    void setTempList(listId, [...list]).then(() => {
      void playList(LIST_IDS.TEMP, index)
    })
  }

  const handlePlayAll = () => {
    if (!list.length) return
    const listId = `recommend__${source}`
    void setTempList(listId, [...list]).then(() => {
      void playList(LIST_IDS.TEMP, 0)
    })
  }

  const handleRefresh = () => {
    void load(true)
  }

  const openSearch = () => {
    setNavActiveId('nav_search')
  }

  return (
    <View style={styles.container}>
      {
        showSearch
          ? (
              <Pressable onPress={openSearch} style={[styles.searchBar, { backgroundColor: theme['c-primary-input-background'] }]}>
                <Icon name="search-2" size={16} color={theme['c-font-label']} />
                <Text size={14} color={theme['c-font-label']} style={styles.searchText}>{t('search_input_placeholder')}</Text>
              </Pressable>
            )
          : null
      }

      <View style={styles.tabs}>
        {
          supportedAccountSources.map(item => {
            const api = getAccountApi(item)
            const active = item == source
            const logged = !!accounts[item]
            return (
              <Button
                key={item}
                onPress={() => { handleSourceChange(item) }}
                style={[styles.tab, active ? { borderBottomColor: theme['c-primary'] } : null]}
              >
                <Text size={15} color={active ? theme['c-primary'] : theme['c-font']}>{api?.name ?? item}</Text>
                <Text size={11} color={logged ? theme['c-primary'] : theme['c-font-label']} style={styles.tabStatus}>
                  {logged ? (accounts[item]?.nickname ? accounts[item].nickname : t('account_status_logged_in')) : t('account_status_not_logged_in')}
                </Text>
              </Button>
            )
          })
        }
      </View>

      {
        !account
          ? (
              <View style={styles.loginBox}>
                <Text size={18} style={styles.loginTitle}>{t('account_login_required_title', { name: accountApi?.name ?? '' })}</Text>
                <Text size={13} color={theme['c-font-label']} style={styles.loginTip}>{t('account_login_required_tip')}</Text>
                <Button onPress={() => { setLoginSource(source) }}>
                  <View style={[styles.loginBtn, { backgroundColor: theme['c-primary'] }]}>
                    <Text size={16} color={theme['c-primary-font']}>{t('recommend_go_login')}</Text>
                  </View>
                </Button>
              </View>
            )
          : (
              <>
                <View style={styles.listHeader}>
                  <View style={styles.listHeaderLeft}>
                    <Text size={16}>{account.nickname ? account.nickname : accountApi?.name}</Text>
                    <Text size={12} color={theme['c-font-label']} style={styles.dateText}>{new Date().toLocaleDateString()}</Text>
                  </View>
                  <View style={styles.listHeaderRight}>
                    <Button disabled={!list.length || loading} onPress={handlePlayAll}>
                      <View style={[styles.smallBtn, { borderColor: theme['c-border-background'] }]}>
                        <Text size={13}>{t('recommend_play_all')}</Text>
                      </View>
                    </Button>
                    <Button disabled={loading} onPress={handleRefresh} style={styles.refreshBtn}>
                      <Text size={13}>{t('recommend_refresh')}</Text>
                    </Button>
                  </View>
                </View>
                {
                  error
                    ? <Text size={13} color={'#e5484d'} style={styles.errorText}>{error}</Text>
                    : null
                }
                <OnlineList
                  ref={listRef}
                  onRefresh={handleRefresh}
                  onLoadMore={() => { listRef.current?.setStatus('end') }}
                  onPlayList={handlePlayList}
                  checkHomePagerIdle
                  rowType="medium"
                />
              </>
            )
      }

      <LoginModal
        visible={loginSource != null}
        source={loginSource}
        onClose={() => { setLoginSource(null) }}
        onLoggedIn={() => { void load(true) }}
      />
    </View>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 6,
    gap: 8,
  },
  searchText: {
    flex: 1,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(127,127,127,0.15)',
  },
  tab: {
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabStatus: {
    marginTop: 2,
  },
  loginBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  loginTitle: {
    textAlign: 'center',
    marginBottom: 8,
  },
  loginTip: {
    textAlign: 'center',
    marginBottom: 20,
  },
  loginBtn: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 10,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  listHeaderLeft: {
    flex: 1,
  },
  listHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    marginTop: 2,
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  refreshBtn: {
    padding: 4,
  },
  errorText: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
})
