import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, type View as ViewType } from 'react-native'

import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import Text from '@/components/common/Text'
import IOSButton from '@/components/ios/Button'
import Image from '@/components/common/Image'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSPopover from '@/components/ios/Popover'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useAccounts } from '@/store/account'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { getDailyDateKey, getDailyRecommend, isAuthRequiredError, logoutAccount } from '@/core/account'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { setNavActiveId } from '@/core/common'
import { setSearchText } from '@/core/search/search'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import { LIST_IDS } from '@/config/constant'
import { createStyle, toMD5, toast } from '@/utils/tools'
import { useIsCollected } from '@/utils/hooks'
import { cancelCollectedList, createCollectedList, findCollectedList } from '@/utils/collect'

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
  // 收藏按「音源 + 日期」快照：每天的推荐各自独立收藏，第二天刷新后自动回到「未收藏」。
  // 日期跟着「本次加载」走（load 时取本地日期），而不是每次渲染取当前时间，
  // 避免跨零点后界面还停在昨天的歌单、收藏状态却提前重置。
  const [dateKey, setDateKey] = useState(getDailyDateKey)
  const sourceListId = `recommend__${source}__${dateKey}`
  const collected = useIsCollected([sourceListId])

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
    // 以本次加载的日期作为快照键：跨天刷新后收藏状态自然重置
    setDateKey(getDailyDateKey())
    setLoading(true)
    setError('')
    // 首次加载 / 切换音源显示「加载中」，点刷新按钮则显示顶部刷新指示器；
    // 否则列表会先空着，看起来像没有内容
    listRef.current?.setStatus(force ? 'refreshing' : 'loading')
    try {
      const result = await getDailyRecommend(source, force)
      if (requestId != requestIdRef.current) return
      setList(result.list)
      listRef.current?.setList(result.list)
      listRef.current?.setStatus('end')
    } catch (err) {
      if (requestId != requestIdRef.current) return
      setList([])
      if (isAuthRequiredError(err)) {
        // 登录态失效：清掉本地账号，界面自动回到登录引导，避免每次刷新都报错
        setError(t('account_login_required_tip'))
        void logoutAccount(source)
      } else {
        setError(err instanceof Error && err.message ? err.message : t('recommend_load_failed'))
      }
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

  const playFrom = (index: number) => {
    if (!list.length) return
    void setTempList(`recommend__${source}`, [...list])
      .then(async() => playList(LIST_IDS.TEMP, index))
      .catch((err: unknown) => {
        toast(err instanceof Error ? err.message : String(err))
      })
  }

  const handlePlayList: OnlineListProps['onPlayList'] = playFrom

  const handlePlayAll = () => {
    playFrom(0)
  }

  const handleRefresh = () => {
    void load(true)
  }

  const handleLoadMore = () => {
    // 每日推荐一次性给全量歌曲：滚到底只需结束状态；
    // 但底部「加载失败，点击重试」也走 onLoadMore，这种情况要真的重新请求
    if (error) handleRefresh()
    else listRef.current?.setStatus('end')
  }

  const handleCollect = async() => {
    if (!list.length) return
    const targetList = findCollectedList([sourceListId])
    if (targetList) {
      // 已收藏：再点一次是取消收藏，而不是更新歌单内容
      await cancelCollectedList(targetList)
      return
    }
    await createCollectedList({
      name: t('recommend_daily_list_name', { name: accountApi?.name ?? source, date: dateKey }),
      id: `${source}_${toMD5(sourceListId)}`,
      source,
      sourceListId,
      loadList: async() => [...list],
    })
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
                <IOSButton
                  title={t('recommend_go_login')}
                  variant="filled"
                  onPress={() => { setLoginSource(source) }}
                />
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
                        <Text size={12} color={theme['c-font-label']} style={styles.dateText}>{dateKey}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.listHeaderRight}>
                    <IOSButton
                      size="small"
                      variant="filled"
                      title={t('recommend_play_all')}
                      disabled={!list.length || loading}
                      onPress={handlePlayAll}
                    />
                    <IOSButton
                      size="small"
                      variant="tinted"
                      title={collected ? t('car_collected') : t('collect')}
                      disabled={!list.length || loading}
                      onPress={handleCollect}
                    />
                    <IOSButton
                      size="small"
                      variant="tinted"
                      title={t('recommend_refresh')}
                      disabled={loading}
                      onPress={handleRefresh}
                    />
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
                  onLoadMore={handleLoadMore}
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
  errorText: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
})
