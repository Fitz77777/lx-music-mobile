import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import CoverGlow from '@/components/ios/CoverGlow'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
import IOSButton from '@/components/ios/Button'
import Text from '@/components/common/Text'
import { BottomOverlayInsetProvider } from '@/components/common/BottomOverlayInset'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useSafeAreaInsets } from '@/utils/hooks/useSafeAreaInsets'
import { useAccounts } from '@/store/account'
import { useI18n } from '@/lang'
import { getDailyDateKey, getDailyRecommend, isAuthRequiredError, logoutAccount } from '@/core/account'
import { getAccountApi } from '@/utils/musicSdk/account'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { LIST_IDS } from '@/config/constant'
import { createStyle, toast, toMD5 } from '@/utils/tools'
import { useIsCollected } from '@/utils/hooks'
import { cancelCollectedList, createCollectedList, findCollectedList } from '@/utils/collect'
import { closeOverlay } from '@/navigation/overlayTransition'

export interface RecommendDailyProps {
  componentId: string
  source: LX.OnlineSource
}

/** 每日推荐歌曲列表：由推荐页的「每日推荐」卡片进入（原型 openPlaylist） */
export default ({ componentId, source }: RecommendDailyProps) => {
  const t = useI18n()
  const { colors } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const accounts = useAccounts()
  const [list, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const [dateKey, setDateKey] = useState(getDailyDateKey)
  const listRef = useRef<OnlineListType>(null)
  const requestIdRef = useRef(0)
  const toggleSourceRef = useRef<MusicToggleModalType>(null)
  const toggleInfoRef = useRef<LX.Music.MusicInfoOnline | null>(null)
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const sourceListId = `recommend__${source}__${dateKey}`
  const collected = useIsCollected([sourceListId])

  const load = useCallback(async(force = false) => {
    if (!account) {
      setList([])
      setError('')
      return
    }
    const requestId = ++requestIdRef.current
    setDateKey(getDailyDateKey())
    setLoading(true)
    setError('')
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

  const playFrom = (index: number) => {
    if (!list.length) return
    void setTempList(`recommend__${source}`, [...list])
      .then(async() => playList(LIST_IDS.TEMP, index))
      .catch((err: unknown) => {
        toast(err instanceof Error ? err.message : String(err))
      })
  }

  const handlePlayList: OnlineListProps['onPlayList'] = playFrom

  const handleRefresh = () => {
    void load(true)
  }

  const handleLoadMore = () => {
    if (error) handleRefresh()
    else listRef.current?.setStatus('end')
  }

  const handleCollect = async() => {
    if (!list.length) return
    const targetList = findCollectedList([sourceListId])
    if (targetList) {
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

  const sourceName = accountApi?.name ?? source
  const sourceColor = getSourceColor(source)
  const dateLabel = useMemo(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
    return match ? `${match[2]}.${match[3]}` : dateKey
  }, [dateKey])

  const header = (
    <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 10 }}>
      <IOSText size={13} color={colors.secondaryLabel} numberOfLines={1}>
        {sourceName} · {dateLabel} · {t('list_song_count', { count: list.length })}
      </IOSText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => { playFrom(0) }}
          disabled={!list.length || loading}
          style={({ pressed }) => ({
            height: 38,
            paddingHorizontal: 16,
            borderRadius: 999,
            backgroundColor: sourceColor,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            opacity: !list.length || loading ? 0.4 : pressed ? 0.84 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          })}
        >
          <IOSIcon name="play" size={13} color="#FFFFFF" />
          <IOSText size={14} weight="600" color="#FFFFFF" numberOfLines={1}>{t('recommend_play_all')}</IOSText>
        </Pressable>
        <Pressable onPress={handleCollect} hitSlop={8} disabled={!list.length || loading}>
          <IOSText size={14} weight="500" color={collected ? sourceColor : colors.secondaryLabel}>
            {collected ? t('car_collected') : t('collect')}
          </IOSText>
        </Pressable>
        <Pressable onPress={handleRefresh} hitSlop={8} disabled={loading}>
          <IOSText size={14} weight="500" color={colors.secondaryLabel}>{t('recommend_refresh')}</IOSText>
        </Pressable>
      </View>
      {error ? <Text size={13} color="#e5484d" style={styles.errorText}>{error}</Text> : null}
    </View>
  )

  return (
    <PageContent safeArea={false}>
      <StatusBar />
      <View style={{ flex: 1 }}>
        <CoverGlow seed={sourceName} height={insets.top + 240} />
        <View style={{ flex: 1 }}>
          <View style={{
            paddingTop: insets.top + 2,
            paddingHorizontal: 14,
            height: insets.top + 52,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <Pressable
              onPress={() => { closeOverlay(componentId) }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('back')}
              style={({ pressed }) => ({
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.9 : 1 }],
              })}
            >
              <IOSIcon name="chevron-left" size={22} color={colors.label} />
            </Pressable>
            <IOSText size={26} weight="700" numberOfLines={1} style={{ flex: 1, marginLeft: 4, letterSpacing: -0.3 }}>
              {t('recommend_daily_page_title')}
            </IOSText>
          </View>
          {
            account
              ? (
                  <BottomOverlayInsetProvider value={92}>
                    <OnlineList
                      ref={listRef}
                      onRefresh={handleRefresh}
                      onLoadMore={handleLoadMore}
                      onPlayList={handlePlayList}
                      onToggleSource={handleToggleSource}
                      checkHomePagerIdle
                      rowType="medium"
                      ListHeaderComponent={header}
                    />
                  </BottomOverlayInsetProvider>
                )
              : (
                  <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}
                    showsVerticalScrollIndicator={false}
                  >
                    {header}
                    <View style={styles.loginBox}>
                      <Text size={18} style={styles.loginTitle}>
                        {t('account_login_required_title', { name: accountApi?.name ?? '' })}
                      </Text>
                      <Text size={13} color={colors.secondaryLabel} style={styles.loginTip}>
                        {t('account_login_required_tip')}
                      </Text>
                      <IOSButton
                        title={t('recommend_go_login')}
                        variant="filled"
                        onPress={() => { setLoginSource(source) }}
                      />
                    </View>
                  </ScrollView>
                )
          }
        </View>
      </View>
      <MusicToggleModal ref={toggleSourceRef} onConfirm={handleToggleConfirm} />
      <LoginModal
        visible={loginSource != null}
        source={loginSource}
        onClose={() => { setLoginSource(null) }}
        onLoggedIn={() => { void load(true) }}
      />
    </PageContent>
  )
}

const styles = createStyle({
  errorText: {
    marginTop: 10,
  },
  loginBox: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 20,
  },
  loginTitle: {
    textAlign: 'center',
  },
  loginTip: {
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
    lineHeight: 19,
  },
})
