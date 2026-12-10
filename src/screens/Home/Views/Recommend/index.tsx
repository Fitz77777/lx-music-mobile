import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View, type View as ViewType } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'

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
import { useListMusics } from '@/store/list/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { getQualityTag } from '@/components/OnlineList/ListItem'
import { useI18n } from '@/lang'
import { getDailyDateKey, getDailyRecommend, isAuthRequiredError, logoutAccount } from '@/core/account'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { setNavActiveId } from '@/core/common'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { LIST_IDS } from '@/config/constant'
import { createStyle, toast } from '@/utils/tools'
import { getList as getSongList } from '@/core/songlist'
import songlistState, { type ListInfoItem } from '@/store/songlist/state'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'
import usePadMetrics from '@/utils/hooks/usePadMetrics'
import useIsPad from '@/utils/hooks/useIsPad'
import { getPadGridLayout, PAD_GRID_GAP, PAD_GRID_PADDING } from '@/theme/ios/padGrid'
import { SkeletonGridCard } from '@/components/ios/Skeleton'

const DEFAULT_SOURCE: LX.OnlineSource = 'wy'

export default memo(() => {
  const { pagePadding, titleSize } = usePadMetrics()
  const isPad = useIsPad()
  // 推荐歌单网格：平板按内容区宽度自适应列数（和歌单广场一致），手机固定两列
  const [gridWidth, setGridWidth] = useState(0)
  const t = useI18n()
  const theme = useTheme()
  const accounts = useAccounts()
  const [source, setSource] = useState<LX.OnlineSource>(DEFAULT_SOURCE)
  // 异步请求返回时用 ref 比对当前音源，避免把旧音源的推荐写进播放列表
  const sourceRef = useRef(source)
  sourceRef.current = source
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const [sourceMenuVisible, setSourceMenuVisible] = useState(false)
  const sourceAnchorRef = useRef<ViewType>(null)
  const [dateKey] = useState(getDailyDateKey)
  const [recommendPlaylists, setRecommendPlaylists] = useState<ListInfoItem[]>([])
  const [recommendLoading, setRecommendLoading] = useState(false)
  const bottomInset = useIOSHomeBottomInset()
  // 平板列数与卡片宽度：和歌单广场共用 getPadGridLayout
  const gridLayout = getPadGridLayout(isPad ? gridWidth : 0)

  // 试听列表（内置的 LIST_IDS.DEFAULT），直接用「我的」页同一份数据
  const trialList = useListMusics(LIST_IDS.DEFAULT)

  const playTrial = (index: number) => {
    void playList(LIST_IDS.DEFAULT, index).catch((err: unknown) => {
      toast(err instanceof Error ? err.message : String(err))
    })
  }

  const openTrialList = () => {
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushListDetailScreen(componentId, LIST_IDS.DEFAULT, t('list_name_default'))
  }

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

  // 推荐歌单：取当前音源歌单广场的首屏推荐（原型推荐页的 2×2 网格）
  useEffect(() => {
    let cancelled = false
    if (!songlistState.sources.includes(source)) {
      setRecommendPlaylists([])
      setRecommendLoading(false)
      return
    }
    const sortId = songlistState.sortList[source]?.[0]?.id ?? ''
    setRecommendLoading(true)
    void getSongList(source, '', sortId, 1).then(info => {
      if (cancelled) return
      setRecommendPlaylists(info.list)
      setRecommendLoading(false)
    }).catch(() => {
      if (cancelled) return
      setRecommendPlaylists([])
      setRecommendLoading(false)
    })
    return () => { cancelled = true }
  }, [source])

  const handleSourceChange = (next: LX.OnlineSource) => {
    if (next == source) return
    setSource(next)
  }

  const openDaily = () => {
    const componentId = commonState.componentIds.home
    if (componentId) navigations.pushRecommendDailyScreen(componentId, source)
  }

  const openSearch = () => {
    setNavActiveId('nav_search')
  }

  const [dailyPlaying, setDailyPlaying] = useState(false)
  // 每日推荐「播放全部」：拉当天列表 → 写入试听列表 → 从第一首开始播
  const handlePlayDaily = async() => {
    if (dailyPlaying) return
    if (!account) {
      toast(t('account_login_required_tip'))
      return
    }
    setDailyPlaying(true)
    const requestSource = source
    try {
      const result = await getDailyRecommend(requestSource)
      // 请求期间切了音源：丢弃旧音源的结果
      if (sourceRef.current != requestSource) return
      if (!result.list.length) {
        toast(t('recommend_load_failed'))
        return
      }
      await setTempList(`recommend__${requestSource}`, [...result.list])
      await playList(LIST_IDS.TEMP, 0)
    } catch (err) {
      if (sourceRef.current != requestSource) return
      if (isAuthRequiredError(err)) {
        toast(t('account_login_required_tip'))
        void logoutAccount(requestSource)
      } else {
        toast(err instanceof Error && err.message ? err.message : String(err))
      }
    } finally {
      setDailyPlaying(false)
    }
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
        paddingHorizontal: pagePadding,
        paddingTop: 4,
      }}>
        <IOSText size={titleSize} weight="700" style={{ flex: 1, letterSpacing: -0.4 }}>{t('nav_recommend')}</IOSText>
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

      {isPad
        ? null
        : <Pressable onPress={openSearch} style={{ marginHorizontal: 20, marginTop: 14 }}>
        <GlassSurface
          radius={999}
          intensity="regular"
          shadow="chip"
          solid
          style={{ height: 48 }}
          contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 9 }}
        >
          <IOSIcon name="search-2" size={18} color={theme['c-font-label']} />
          <IOSText size={15} color={theme['c-font-label']} numberOfLines={1} style={{ flex: 1 }}>
            {t('search_input_placeholder')}
          </IOSText>
        </GlassSurface>
      </Pressable>
      }

      <DailyCard
        sourceColor={getSourceColor(source)}
        sourceName={sourceName}
        date={dateLabel}
        onPress={openDaily}
        onPlayAll={() => { void handlePlayDaily() }}
        playing={dailyPlaying}
      />

      {recommendLoading || recommendPlaylists.length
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
              <View
                onLayout={e => { setGridWidth(e.nativeEvent.layout.width) }}
                style={[
                  { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: isPad ? PAD_GRID_PADDING : 20 },
                  isPad ? { columnGap: PAD_GRID_GAP } : { justifyContent: 'space-between' },
                ]}
              >
                {
                  recommendLoading && !recommendPlaylists.length
                    ? Array.from({ length: isPad ? Math.max(4, gridLayout.num * 2) : 4 }).map((_, index) => (
                        <SkeletonGridCard
                          key={`recommend_skeleton_${index}`}
                          width={isPad && gridWidth > 0 ? gridLayout.width : '47%'}
                          radius={22}
                        />
                    ))
                    : recommendPlaylists.slice(0, isPad ? Math.max(4, gridLayout.num * 2) : 4).map((item, index) => (
                    <Pressable
                      key={`${item.source}_${item.id}`}
                      style={{
                        width: isPad && gridWidth > 0 ? gridLayout.width : '47%',
                        marginBottom: 16,
                      }}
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

      {trialList.length
        ? (
            <>
              <View style={{
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                marginTop: 26,
                marginBottom: 6,
              }}>
                <IOSText size={20} weight="700" style={{ letterSpacing: -0.2 }}>{t('list_name_default')}</IOSText>
                <Pressable onPress={openTrialList} hitSlop={8}>
                  <IOSText size={14} weight="500" color={getSourceColor(source)}>{t('all')} ›</IOSText>
                </Pressable>
              </View>
              {
                trialList.slice(0, TRIAL_LIST_LIMIT).map((musicInfo, index) => (
                  <TrialRow
                    key={`${musicInfo.id}_${index}`}
                    musicInfo={musicInfo}
                    index={index}
                    onPress={() => { playTrial(index) }}
                  />
                ))
              }
            </>
          )
        : null}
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

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {header}
      </ScrollView>
    </View>
  )
})

const TRIAL_LIST_LIMIT = 10
/** 与歌单详情歌曲行一致：58pt 行高、20pt 左缩进、序号 + 标题 + 音源/音质/歌手 */
const TrialRow = memo(({ musicInfo, index, onPress }: {
  musicInfo: LX.Music.MusicInfo
  index: number
  onPress: () => void
}) => {
  const t = useI18n()
  const { colors, accent, withAlpha } = useIOSTheme()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const isShowAlbumName = useSettingValue('list.isShowAlbumName')
  const playMusicInfo = usePlayerMusicInfo()
  const tagInfo = getQualityTag(musicInfo, t)
  const isCurrent = (playMusicInfo as unknown as { id?: string } | null)?.id == musicInfo.id
  const sourceColor = getSourceColor(musicInfo.source)
  const sourceName = musicInfo.source == 'local'
    ? t('source_local')
    : t(`source_${sourceNameType}_${musicInfo.source}` as 'source_alias_wy')
  const singer = `${musicInfo.singer}${isShowAlbumName && musicInfo.meta.albumName ? ` · ${musicInfo.meta.albumName}` : ''}`

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${musicInfo.name} - ${musicInfo.singer}`}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 58,
        marginHorizontal: 12,
        paddingHorizontal: 8,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <IOSText
        size={15}
        weight="500"
        color={isCurrent ? accent : colors.tertiaryLabel}
        numberOfLines={1}
        allowFontScaling={false}
        style={{ width: 22, textAlign: 'center', lineHeight: 20 }}
      >{index + 1}</IOSText>
      <View style={{ flex: 1, marginLeft: 10, justifyContent: 'center' }}>
        <IOSText
          size={16}
          weight="500"
          color={isCurrent ? accent : undefined}
          numberOfLines={1}
          allowFontScaling={false}
          style={{ lineHeight: 20 }}
        >{musicInfo.name}</IOSText>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 }}>
          <View style={{
            borderRadius: 4,
            paddingHorizontal: 4,
            backgroundColor: withAlpha(sourceColor, 0.12),
            flexShrink: 0,
          }}>
            <IOSText
              size={9.5}
              weight="700"
              color={sourceColor}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ lineHeight: 15, letterSpacing: 0.2 }}
            >{sourceName}</IOSText>
          </View>
          {
            tagInfo.variant
              ? (
                  <View style={{
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: colors.tertiaryLabel,
                    paddingHorizontal: 4,
                    flexShrink: 0,
                  }}>
                    <IOSText
                      size={9}
                      weight="700"
                      color={colors.tertiaryLabel}
                      numberOfLines={1}
                      allowFontScaling={false}
                      style={{ lineHeight: 12, letterSpacing: 0.3 }}
                    >{tagInfo.text}</IOSText>
                  </View>
                )
              : null
          }
          <IOSText
            size={13}
            color={colors.secondaryLabel}
            numberOfLines={1}
            allowFontScaling={false}
            style={{ flexShrink: 1, lineHeight: 17 }}
          >{singer}</IOSText>
        </View>
      </View>
      {musicInfo.interval
        ? (
            <IOSText
              size={12}
              color={colors.tertiaryLabel}
              numberOfLines={1}
              allowFontScaling={false}
              style={{ lineHeight: 16 }}
            >{musicInfo.interval}</IOSText>
          )
        : null}
    </Pressable>
  )
})

const DailyCard = memo(({ sourceColor, sourceName, date, onPress, onPlayAll, playing }: {
  sourceColor: string
  sourceName: string
  date: string
  onPress: () => void
  onPlayAll: () => void
  playing?: boolean
}) => {
  const t = useI18n()
  const { isDark, colors } = useIOSTheme()
  return (
    <View
      style={{
        marginHorizontal: 20,
        marginTop: 18,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: isDark ? withAlpha(sourceColor, 0.10) : withAlpha(sourceColor, 0.07),
      }}
    >
      <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} width="100%" height="100%">
        <Defs>
          <LinearGradient id="daily-bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={sourceColor} stopOpacity={isDark ? 0.30 : 0.18} />
            <Stop offset="0.6" stopColor={sourceColor} stopOpacity={isDark ? 0.12 : 0.06} />
            <Stop offset="1" stopColor={colors.secondaryGroupedBackground} stopOpacity={0.9} />
          </LinearGradient>
          <RadialGradient id="daily-hl" cx="0.78" cy="0.12" r="0.6">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isDark ? 0 : 0.72} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#daily-bg)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#daily-hl)" />
      </Svg>
      <View style={{ padding: 20 }}>
        {/* 文案区域点击进入每日推荐歌单，两个按钮各自独立响应，避免嵌套 Pressable 抢事件 */}
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <IOSText size={12.5} weight="600" color={colors.secondaryLabel} numberOfLines={1} style={{ flex: 1 }}>
              {sourceName} · {t('recommend_personalized')}
            </IOSText>
            <IOSText size={12.5} weight="600" color={colors.secondaryLabel}>{date}</IOSText>
          </View>
          <IOSText size={23} weight="700" style={{ marginTop: 10, letterSpacing: -0.3 }} numberOfLines={1}>
            {t('recommend_daily_title', { count: 30 })}
          </IOSText>
          <IOSText size={13.5} color={colors.secondaryLabel} style={{ marginTop: 5 }} numberOfLines={2}>
            {t('recommend_daily_desc', { name: sourceName })}
          </IOSText>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('recommend_play_all')}
            onPress={onPlayAll}
            disabled={playing}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 16,
              height: 36,
              borderRadius: 999,
              backgroundColor: sourceColor,
              opacity: playing ? 0.5 : pressed ? 0.8 : 1,
            })}
          >
            <IOSIcon name="play" size={11} color="#FFFFFF" />
            <IOSText size={14} weight="600" color="#FFFFFF">{t('recommend_play_all')}</IOSText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('recommend_view_list')}
            onPress={onPress}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 16,
              height: 36,
              borderRadius: 999,
              backgroundColor: withAlpha(sourceColor, isDark ? 0.22 : 0.12),
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <IOSText size={14} weight="600" color={sourceColor}>{t('recommend_view_list')}</IOSText>
          </Pressable>
        </View>
      </View>
    </View>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
})

