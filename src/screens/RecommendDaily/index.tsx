import { memo, useCallback, useEffect, useId, useRef, useState } from 'react'
import { Animated, Pressable, ScrollView, View } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'

import PageContent from '@/components/PageContent'
import StatusBar from '@/components/common/StatusBar'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import LoginModal from '@/components/Account/LoginModal'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import CoverGlow from '@/components/ios/CoverGlow'
import GlassSurface from '@/components/ios/Glass'
import IOSText from '@/components/ios/Text'
import IOSIcon from '@/components/ios/Icon'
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

export interface RecommendDailyProps {
  componentId: string
  source: LX.OnlineSource
}

const PIC_SIZE = 120
const STICKY_OFFSET = 118

const formatDailyDate = (dateKey: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  return match ? `${match[2]}.${match[3]}` : dateKey
}

/**
 * 每日推荐没有官方封面，用音源色 + 日期生成一张「日期卡」，
 * 和歌单详情的实拍封面区分开，但尺寸、圆角、头部排版保持一致。
 */
const DailyCover = memo(({ color, dateKey, size = PIC_SIZE, compact = false }: {
  color: string
  dateKey: string
  size?: number
  compact?: boolean
}) => {
  const { isDark } = useIOSTheme()
  const t = useI18n()
  const id = useId().replace(/:/g, '')
  const label = formatDailyDate(dateKey)
  return (
    <View style={{
      width: size,
      height: size,
      borderRadius: compact ? size * 0.3 : 26,
      overflow: 'hidden',
      backgroundColor: color,
    }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={1} />
            <Stop offset="1" stopColor={color} stopOpacity={0.78} />
          </LinearGradient>
          <RadialGradient id={`${id}-hl`} cx="0.78" cy="0.12" r="0.7">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isDark ? 0.3 : 0.42} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={`${id}-sh`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.45" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}-bg)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}-hl)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}-sh)`} />
      </Svg>
      {
        compact
          ? (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <IOSText size={size * 0.36} weight="800" color="#FFFFFF" allowFontScaling={false}>{label}</IOSText>
              </View>
            )
          : (
              <View style={{ flex: 1, justifyContent: 'space-between', padding: 12 }}>
                <IOSText size={11} weight="700" color="rgba(255,255,255,0.92)" allowFontScaling={false} style={{ letterSpacing: 0.3 }}>
                  {t('recommend_daily_page_title')}
                </IOSText>
                <IOSText size={28} weight="800" color="#FFFFFF" allowFontScaling={false} style={{ lineHeight: 32, letterSpacing: -0.4 }}>
                  {label}
                </IOSText>
              </View>
            )
      }
    </View>
  )
})

/** 每日推荐歌曲列表：由推荐页的「每日推荐」卡片进入（原型 openPlaylist） */
export default ({ componentId, source }: RecommendDailyProps) => {
  const t = useI18n()
  const { colors, accent, withAlpha } = useIOSTheme()
  const insets = useSafeAreaInsets()
  const accounts = useAccounts()
  const [list, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginSource, setLoginSource] = useState<LX.OnlineSource | null>(null)
  const [dateKey, setDateKey] = useState(getDailyDateKey)
  const [sticky, setSticky] = useState(false)
  const stickyAnim = useRef(new Animated.Value(0)).current
  const listRef = useRef<OnlineListType>(null)
  const requestIdRef = useRef(0)
  const toggleSourceRef = useRef<MusicToggleModalType>(null)
  const toggleInfoRef = useRef<LX.Music.MusicInfoOnline | null>(null)
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const sourceListId = `recommend__${source}__${dateKey}`
  const collected = useIsCollected([sourceListId])

  useEffect(() => {
    Animated.timing(stickyAnim, {
      toValue: sticky ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start()
  }, [sticky, stickyAnim])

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

  // 头部排版与歌单详情一致：120 封面 + 右侧标题/来源/简介/数量，下面是操作区
  const header = (
    <View style={{ paddingTop: insets.top + 6 }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 20, alignItems: 'flex-start', gap: 16 }}>
        <DailyCover color={sourceColor} dateKey={dateKey} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <IOSText
            size={21}
            weight="700"
            numberOfLines={2}
            style={{ lineHeight: 27, letterSpacing: -0.2, marginBottom: 8 }}
          >{t('recommend_daily_page_title')}</IOSText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 }}>
            <View style={{ borderRadius: 4, paddingHorizontal: 4, backgroundColor: withAlpha(sourceColor, 0.12), flexShrink: 0 }}>
              <IOSText size={9.5} weight="700" color={sourceColor} numberOfLines={1} allowFontScaling={false} style={{ lineHeight: 15, letterSpacing: 0.2 }}>
                {sourceName}
              </IOSText>
            </View>
            <IOSText
              size={13}
              weight="600"
              color={colors.secondaryLabel}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ flex: 1, lineHeight: 17 }}
            >{account ? (account.nickname ? account.nickname : sourceName) : t('account_status_not_logged_in')}</IOSText>
          </View>
          <IOSText
            variant="footnote"
            color={colors.secondaryLabel}
            numberOfLines={2}
            style={{ lineHeight: 20 }}
          >{t('recommend_daily_desc', { name: sourceName })}</IOSText>
          {
            list.length
              ? (
                  <IOSText
                    size={12}
                    color={colors.tertiaryLabel}
                    numberOfLines={1}
                    allowFontScaling={false}
                    style={{ marginTop: 4, lineHeight: 16 }}
                  >{t('list_song_count', { count: list.length })}</IOSText>
                )
              : null
          }
        </View>
      </View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 6,
      }}>
        {
          account
            ? (
                <>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => { playFrom(0) }}
                    disabled={!list.length || loading}
                    style={({ pressed }) => ({
                      height: 40,
                      paddingHorizontal: 18,
                      borderRadius: 999,
                      backgroundColor: accent,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      opacity: !list.length || loading ? 0.4 : pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                      shadowColor: accent,
                      shadowOpacity: !list.length || loading ? 0 : pressed ? 0.2 : 0.3,
                      shadowRadius: 10,
                      shadowOffset: { width: 0, height: 8 },
                      elevation: !list.length || loading ? 0 : 6,
                    })}
                  >
                    <IOSIcon name="play" size={14} color="#FFFFFF" />
                    <IOSText size={15} weight="600" color="#FFFFFF" numberOfLines={1}>{t('play_all')}</IOSText>
                  </Pressable>
                  <GlassSurface
                    radius={999}
                    intensity="regular"
                    shadow="chip"
                    style={{ height: 40 }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => { void handleCollect() }}
                      disabled={!list.length || loading}
                      style={({ pressed }) => ({
                        flex: 1,
                        paddingHorizontal: 18,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        borderRadius: 999,
                        overflow: 'hidden',
                        opacity: !list.length || loading ? 0.4 : 1,
                        backgroundColor: pressed ? withAlpha(colors.label, 0.06) : 'transparent',
                      })}
                    >
                      <IOSIcon name="love" size={17} color={collected ? accent : colors.label} />
                      <IOSText size={15} weight="600" numberOfLines={1}>
                        {collected ? t('car_collected') : t('collect')}
                      </IOSText>
                    </Pressable>
                  </GlassSurface>
                </>
              )
            : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => { setLoginSource(source) }}
                  style={({ pressed }) => ({
                    height: 40,
                    paddingHorizontal: 18,
                    borderRadius: 999,
                    backgroundColor: accent,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    opacity: pressed ? 0.86 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                    shadowColor: accent,
                    shadowOpacity: pressed ? 0.2 : 0.3,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 8 },
                    elevation: pressed ? 0 : 6,
                  })}
                >
                  <IOSText size={15} weight="600" color="#FFFFFF" numberOfLines={1}>{t('recommend_go_login')}</IOSText>
                </Pressable>
              )
        }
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
                      showCover={false}
                      carded
                      onScroll={y => {
                        if ((y > STICKY_OFFSET) !== sticky) setSticky(y > STICKY_OFFSET)
                      }}
                      ListHeaderComponent={header}
                    />
                  </BottomOverlayInsetProvider>
                )
              : (
                  <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
                    showsVerticalScrollIndicator={false}
                  >
                    {header}
                    <View style={styles.loginBox}>
                      <IOSIcon name="music_time" size={40} color={colors.tertiaryLabel} />
                      <Text size={13} color={colors.secondaryLabel} style={styles.loginTip}>
                        {t('account_login_required_tip')}
                      </Text>
                    </View>
                  </ScrollView>
                )
          }
          <Animated.View
            pointerEvents={sticky && account ? 'auto' : 'none'}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: insets.top + 6,
              opacity: stickyAnim,
              transform: [
                { translateY: stickyAnim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
                { scale: stickyAnim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
              ],
            }}
          >
            <GlassSurface
              radius={999}
              intensity="regular"
              androidBlur
              shadow="float"
              style={{ height: 50, marginHorizontal: 14 }}
              contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 6 }}
            >
              <DailyCover color={sourceColor} dateKey={dateKey} size={38} compact />
              <IOSText size={15} weight="600" numberOfLines={1} allowFontScaling={false} style={{ flex: 1, marginLeft: 10 }}>
                {t('recommend_daily_page_title')}
              </IOSText>
              <Pressable
                onPress={() => { playFrom(0) }}
                hitSlop={6}
                accessibilityRole="button"
                disabled={!list.length}
                style={({ pressed }) => ({
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: accent,
                  opacity: !list.length ? 0.4 : pressed ? 0.8 : 1,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                })}
              >
                <IOSIcon name="play" size={16} color="#FFFFFF" />
              </Pressable>
            </GlassSurface>
          </Animated.View>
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
    paddingHorizontal: 20,
  },
  loginBox: {
    alignItems: 'center',
    paddingTop: 90,
    paddingHorizontal: 40,
  },
  loginTip: {
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 19,
  },
})
