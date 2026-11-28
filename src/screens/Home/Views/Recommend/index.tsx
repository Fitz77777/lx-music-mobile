import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, type View as ViewType } from 'react-native'

import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import Text from '@/components/common/Text'
import Button from '@/components/common/Button'
import Image from '@/components/common/Image'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSPopover from '@/components/ios/Popover'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useAccounts } from '@/store/account'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { getDailyRecommend } from '@/core/account'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { createList, setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { setNavActiveId } from '@/core/common'
import { setSearchText } from '@/core/search/search'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import listState from '@/store/list/state'
import { LIST_IDS } from '@/config/constant'
import { createStyle, toMD5, toast } from '@/utils/tools'

const DEFAULT_SOURCE: LX.OnlineSource = 'wy'

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const accounts = useAccounts()
  const [source, setSource] = useState<LX.OnlineSource>(DEFAULT_SOURCE)
  const [list, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const listRef = useRef<OnlineListType>(null)
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const requestIdRef = useRef(0)
  const [sourceMenuVisible, setSourceMenuVisible] = useState(false)
  const sourceAnchorRef = useRef<ViewType>(null)
  const toggleSourceRef = useRef<MusicToggleModalType>(null)
  const toggleInfoRef = useRef<LX.Music.MusicInfoOnline | null>(null)

  const sourceItems = useMemo(() => supportedAccountSources.map(item => {
    const api = getAccountApi(item)
    const itemAccount = accounts[item]
    return {
      key: item,
      label: api?.name ?? item,
      description: itemAccount
        ? (itemAccount.nickname ? itemAccount.nickname : t('account_status_logged_in'))
        : t('account_status_not_logged_in'),
      color: getSourceColor(item),
      selected: item == source,
    }
  }), [accounts, source, t])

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

  const handleCollect = async() => {
    if (!list.length) return
    const date = new Date().toLocaleDateString()
    const sourceListId = `recommend__${source}__${date}`
    const targetList = listState.userList.find(l => l.sourceListId == sourceListId)
    if (targetList) {
      toast(t('recommend_collected'))
      return
    }
    try {
      await createList({
        name: t('recommend_daily_list_name', { name: accountApi?.name ?? source, date }),
        id: `${source}_${toMD5(sourceListId)}`,
        list: [...list],
        source,
        sourceListId,
      })
      toast(t('collect_success'))
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err))
    }
  }

  const handleSearchMusic = (musicInfo: LX.Music.MusicInfoOnline) => {
    setSearchText(musicInfo.name)
    global.app_event.searchMusic(musicInfo.name)
    setNavActiveId('nav_search')
  }

  const handleToggleSource = (musicInfo: LX.Music.MusicInfoOnline) => {
    toggleInfoRef.current = musicInfo
    toggleSourceRef.current?.show({ musicInfo, listId: LIST_IDS.TEMP })
  }

  const handleToggleConfirm = (musicInfo: LX.Music.MusicInfoOnline) => {
    const old = toggleInfoRef.current
    if (old) {
      setList(prev => {
        const next = prev.map(item => item.id == old.id ? musicInfo : item)
        listRef.current?.setList(next)
        return next
      })
    }
    return true
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <IOSSourcePill
          source={source}
          label={accountApi?.name ?? source}
          anchorRef={sourceAnchorRef}
          onPress={() => { setSourceMenuVisible(true) }}
        />
      </View>
      <IOSPopover
        visible={sourceMenuVisible}
        anchorRef={sourceAnchorRef}
        items={sourceItems}
        onClose={() => { setSourceMenuVisible(false) }}
        onSelect={key => {
          setSourceMenuVisible(false)
          handleSourceChange(key as LX.OnlineSource)
        }}
      />

      {
        !account
          ? (
              <View style={styles.loginBox}>
                <Text size={18} style={styles.loginTitle}>{t('account_login_required_title', { name: accountApi?.name ?? '' })}</Text>
                <Text size={13} color={theme['c-font-label']} style={styles.loginTip}>{t('account_login_required_tip')}</Text>
                <Button onPress={() => { setLoginSource(source) }}>
                  <View style={[styles.loginBtn, { backgroundColor: theme['c-primary'] }]}>
                    <Text size={14} color="#fff">{t('recommend_go_login')}</Text>
                  </View>
                </Button>
              </View>
            )
          : (
              <>
                <View style={styles.listHeader}>
                  <View style={styles.listHeaderLeft}>
                    <View style={styles.accountRow}>
                      {
                        account.avatar
                          ? <Image url={account.avatar} style={styles.avatar} />
                          : (
                              <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: theme['c-primary-light-900-alpha-200'] }]}>
                                <Text size={15} color={theme['c-primary']}>{(account.nickname ? account.nickname : (accountApi?.name ?? source)).slice(0, 1)}</Text>
                              </View>
                            )
                      }
                      <View style={styles.accountMeta}>
                        <Text size={16} numberOfLines={1}>{account.nickname ? account.nickname : accountApi?.name}</Text>
                        <Text size={12} color={theme['c-font-label']} style={styles.dateText}>{new Date().toLocaleDateString()}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.listHeaderRight}>
                    <Button disabled={!list.length || loading} onPress={handleCollect}>
                      <View style={[styles.smallBtn, { borderColor: theme['c-border-background'] }]}>
                        <Text size={13}>{t('collect')}</Text>
                      </View>
                    </Button>
                    <Button disabled={!list.length || loading} onPress={handlePlayAll}>
                      <View style={[styles.smallBtn, { borderColor: theme['c-border-background'] }]}>
                        <Text size={13}>{t('recommend_play_all')}</Text>
                      </View>
                    </Button>
                    <Button disabled={loading} onPress={handleRefresh}>
                      <View style={[styles.smallBtn, { borderColor: theme['c-border-background'] }]}>
                        <Text size={13}>{t('recommend_refresh')}</Text>
                      </View>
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
                  onSearchMusic={handleSearchMusic}
                  onToggleSource={handleToggleSource}
                  checkHomePagerIdle
                  rowType="medium"
                />
              </>
            )
      }

      <MusicToggleModal ref={toggleSourceRef} onConfirm={handleToggleConfirm} />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 999,
    marginRight: 10,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountMeta: {
    flex: 1,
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
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 8,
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
    flexShrink: 0,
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
  errorText: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
})
