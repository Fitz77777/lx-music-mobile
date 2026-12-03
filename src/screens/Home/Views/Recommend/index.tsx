import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View, type View as ViewType } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'

import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import Text from '@/components/common/Text'
import IOSButton from '@/components/ios/Button'
import Image from '@/components/common/Image'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import GlassSurface from '@/components/ios/Glass'
import CoverArt from '@/components/ios/CoverArt'
import { withAlpha } from '@/theme/ios/tokens'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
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
import { getList as getSongList } from '@/core/songlist'
import songlistState, { type ListInfoItem } from '@/store/songlist/state'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'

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
  const [recommendPlaylists, setRecommendPlaylists] = useState<ListInfoItem[]>([])
  const bottomInset = useIOSHomeBottomInset()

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

  // 选题歌单：取当前音源歌单广场的首屏推荐（原型推荐页的 2×2 网格）
  useEffect(() => {
    let cancelled = false
    if (!songlistState.sources.includes(source)) {
      setRecommendPlaylists([])
      return
    }
    const sortId = songlistState.sortList[source]?.[0]?.id ?? ''
    void getSongList(source, '', sortId, 1).then(info => {
      if (!cancelled) setRecommendPlaylists(info.list.slice(0, 4))
    }).catch(() => {
      if (!cancelled) setRecommendPlaylists([])
    })
    return () => { cancelled = true }
  }, [source])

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
      const next = list.map(item => item.id == old.id ? musicInfo : item)
      setList(next)
      listRef.current?.setList(next)
    }
    return true
  }

  const openSearch = () => {
    setNavActiveId('nav_search')
  }

  const sourceName = accountApi?.name ?? source
  const dateLabel = (() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
    return match ? `${match[2]}.${match[3]}` : dateKey
  })()

  const header = (
    <View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 4,
      }}>
        <IOSText size={34} weight="700" style={{ flex: 1, letterSpacing: -0.4 }}>{t('nav_recommend')}</IOSText>
        {
          account
            ? (
                account.avatar
                  ? <Image url={account.avatar} style={{ width: 34, height: 34, borderRadius: 17, marginRight: 8 }} />
                  : (
                      <View style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        marginRight: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: withAlpha(getSourceColor(source), 0.14),
                      }}>
                        <IOSText size={15} weight="600" color={getSourceColor(source)}>
                          {(account.nickname ? account.nickname : sourceName).slice(0, 1)}
                        </IOSText>
                      </View>
                    )
              )
            : null
        }
        <IOSSourcePill
          source={source}
          label={sourceName}
          anchorRef={sourceAnchorRef}
          onPress={() => { setSourceMenuVisible(true) }}
          open={sourceMenuVisible}
        />
      </View>

      <Pressable onPress={openSearch} style={{ marginHorizontal: 20, marginTop: 14 }}>
        <GlassSurface
          radius={999}
          intensity="regular"
          shadow="chip"
          style={{ height: 48 }}
          contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 9 }}
        >
          <IOSIcon name="search-2" size={18} color={theme['c-font-label']} />
          <IOSText size={15} color={theme['c-font-label']} numberOfLines={1} style={{ flex: 1 }}>
            {t('search_input_placeholder')}
          </IOSText>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 8,
            height: 22,
            borderRadius: 7,
            backgroundColor: withAlpha(getSourceColor(source), 0.10),
          }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: getSourceColor(source) }} />
            <IOSText size={10.5} weight="600" color={getSourceColor(source)}>{sourceName}</IOSText>
          </View>
        </GlassSurface>
      </Pressable>

      <DailyCard
        sourceColor={getSourceColor(source)}
        sourceName={sourceName}
        date={dateLabel}
        count={list.length}
        loading={loading}
        onPlay={handlePlayAll}
      />

      {recommendPlaylists.length
        ? (
            <>
              <View style={{
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                marginTop: 26,
                marginBottom: 12,
              }}>
                <IOSText size={20} weight="700" style={{ letterSpacing: -0.2 }}>{t('recommend_featured_playlists')}</IOSText>
                <Pressable onPress={() => { setNavActiveId('nav_songlist') }} hitSlop={8}>
                  <IOSText size={14} weight="500" color={getSourceColor(source)}>{t('all')} ›</IOSText>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 20 }}>
                {
                  recommendPlaylists.map((item, index) => (
                    <Pressable
                      key={`${item.source}_${item.id}`}
                      style={{ width: '47%', marginBottom: 16 }}
                      onPress={() => {
                        const componentId = commonState.componentIds.home
                        if (!componentId) return
                        navigations.pushSonglistDetailScreen(componentId, item)
                      }}
                    >
                      <CoverArt url={item.img} seed={item.id || index} radius={22} style={{ width: '100%', aspectRatio: 1 }} />
                      <IOSText size={13.5} weight="600" numberOfLines={2} style={{ marginTop: 8, lineHeight: 18 }}>{item.name}</IOSText>
                      <IOSText size={11.5} color={theme['c-font-label']} numberOfLines={1} style={{ marginTop: 2 }}>
                        {item.play_count ?? item.author ?? ''}
                      </IOSText>
                    </Pressable>
                  ))
                }
              </View>
            </>
          )
        : null}

      <View style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 26,
        marginBottom: 4,
      }}>
        <IOSText size={20} weight="700" style={{ letterSpacing: -0.2 }}>{t('recommend_today_songs')}</IOSText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable onPress={handleCollect} hitSlop={8} disabled={!list.length || loading}>
            <IOSText size={14} weight="500" color={collected ? getSourceColor(source) : theme['c-font-label']}>
              {collected ? t('car_collected') : t('collect')}
            </IOSText>
          </Pressable>
          <Pressable onPress={handleRefresh} hitSlop={8} disabled={loading}>
            <IOSText size={14} weight="500" color={theme['c-font-label']}>{t('recommend_refresh')}</IOSText>
          </Pressable>
        </View>
      </View>
      {error ? <Text size={13} color={'#e5484d'} style={styles.errorText}>{error}</Text> : null}
    </View>
  )

  return (
    <View style={styles.container}>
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
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {header}
                <View style={styles.loginBox}>
                  <Text size={18} style={styles.loginTitle}>{t('account_login_required_title', { name: accountApi?.name ?? '' })}</Text>
                  <Text size={13} color={theme['c-font-label']} style={styles.loginTip}>{t('account_login_required_tip')}</Text>
                  <IOSButton
                    title={t('recommend_go_login')}
                    variant="filled"
                    onPress={() => { setLoginSource(source) }}
                  />
                </View>
              </ScrollView>
            )
          : (
              <OnlineList
                ref={listRef}
                onRefresh={handleRefresh}
                onLoadMore={handleLoadMore}
                onPlayList={handlePlayList}
                onSearchMusic={handleSearchMusic}
                onToggleSource={handleToggleSource}
                checkHomePagerIdle
                rowType="medium"
                ListHeaderComponent={header}
              />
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

const DailyCard = memo(({ sourceColor, sourceName, date, count, loading, onPlay }: {
  sourceColor: string
  sourceName: string
  date: string
  count: number
  loading: boolean
  onPlay: () => void
}) => {
  const t = useI18n()
  const { isDark, colors } = useIOSTheme()
  return (
    <View style={{
      marginHorizontal: 20,
      marginTop: 18,
      borderRadius: 28,
      overflow: 'hidden',
      backgroundColor: isDark ? withAlpha(sourceColor, 0.10) : withAlpha(sourceColor, 0.07),
    }}>
      <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} width="100%" height="100%">
        <Defs>
          <LinearGradient id="daily-bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={sourceColor} stopOpacity={isDark ? 0.30 : 0.18} />
            <Stop offset="0.6" stopColor={sourceColor} stopOpacity={isDark ? 0.12 : 0.06} />
            <Stop offset="1" stopColor={colors.secondaryGroupedBackground} stopOpacity={0.9} />
          </LinearGradient>
          <RadialGradient id="daily-hl" cx="0.78" cy="0.12" r="0.6">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isDark ? 0.16 : 0.72} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#daily-bg)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#daily-hl)" />
      </Svg>
      <View style={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <IOSText size={12.5} weight="600" color={colors.secondaryLabel} numberOfLines={1} style={{ flex: 1 }}>
            {sourceName} · {t('recommend_personalized')}
          </IOSText>
          <IOSText size={12.5} weight="600" color={colors.secondaryLabel}>{date}</IOSText>
        </View>
        <IOSText size={23} weight="700" style={{ marginTop: 10, letterSpacing: -0.3 }} numberOfLines={1}>
          {t('recommend_daily_title', { count: count || 30 })}
        </IOSText>
        <IOSText size={13.5} color={colors.secondaryLabel} style={{ marginTop: 5 }} numberOfLines={2}>
          {t('recommend_daily_desc', { name: sourceName })}
        </IOSText>
        <Pressable
          onPress={onPlay}
          disabled={!count || loading}
          style={({ pressed }) => ({
            marginTop: 14,
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 16,
            height: 36,
            borderRadius: 999,
            backgroundColor: sourceColor,
            opacity: !count || loading ? 0.4 : pressed ? 0.82 : 1,
          })}
        >
          <IOSIcon name="play" size={13} color="#FFFFFF" />
          <IOSText size={14} weight="600" color="#FFFFFF">{t('recommend_play_all')}</IOSText>
        </Pressable>
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 52,
    paddingBottom: 20,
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
