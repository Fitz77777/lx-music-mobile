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
import { useI18n } from '@/lang'
import { getDailyDateKey } from '@/core/account'
import { supportedAccountSources, getAccountApi } from '@/utils/musicSdk/account'
import { setNavActiveId } from '@/core/common'
import { createStyle } from '@/utils/tools'
import { getList as getSongList } from '@/core/songlist'
import songlistState, { type ListInfoItem } from '@/store/songlist/state'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'

const DEFAULT_SOURCE: LX.OnlineSource = 'wy'

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const { solidBackground } = useIOSTheme()
  const accounts = useAccounts()
  const [source, setSource] = useState<LX.OnlineSource>(DEFAULT_SOURCE)
  const account = accounts[source]
  const accountApi = getAccountApi(source)
  const [sourceMenuVisible, setSourceMenuVisible] = useState(false)
  const sourceAnchorRef = useRef<ViewType>(null)
  const [dateKey] = useState(getDailyDateKey)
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
  }

  const openDaily = () => {
    const componentId = commonState.componentIds.home
    if (componentId) navigations.pushRecommendDailyScreen(componentId, source)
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
          solid={solidBackground}
          style={{ height: 48 }}
          contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 9 }}
        >
          <IOSIcon name="search-2" size={18} color={theme['c-font-label']} />
          <IOSText size={15} color={theme['c-font-label']} numberOfLines={1} style={{ flex: 1 }}>
            {t('search_input_placeholder')}
          </IOSText>
        </GlassSurface>
      </Pressable>

      <DailyCard
        sourceColor={getSourceColor(source)}
        sourceName={sourceName}
        date={dateLabel}
        onPress={openDaily}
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

const DailyCard = memo(({ sourceColor, sourceName, date, onPress }: {
  sourceColor: string
  sourceName: string
  date: string
  onPress: () => void
}) => {
  const t = useI18n()
  const { isDark, colors } = useIOSTheme()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        marginHorizontal: 20,
        marginTop: 18,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: isDark ? withAlpha(sourceColor, 0.10) : withAlpha(sourceColor, 0.07),
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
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
          {t('recommend_daily_title', { count: 30 })}
        </IOSText>
        <IOSText size={13.5} color={colors.secondaryLabel} style={{ marginTop: 5 }} numberOfLines={2}>
          {t('recommend_daily_desc', { name: sourceName })}
        </IOSText>
        <View style={{
          marginTop: 14,
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 16,
          height: 36,
          borderRadius: 999,
          backgroundColor: sourceColor,
        }}>
          <IOSText size={14} weight="600" color="#FFFFFF">{t('recommend_view_list')}</IOSText>
          <IOSIcon name="chevron-right" size={12} color="#FFFFFF" />
        </View>
      </View>
    </Pressable>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
})

