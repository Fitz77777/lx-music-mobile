import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Keyboard, Pressable, ScrollView, TextInput, View } from 'react-native'

import IOSIcon from '@/components/ios/Icon'
import IOSHeart from '@/components/ios/Heart'
import IOSText from '@/components/ios/Text'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSPopover from '@/components/ios/Popover'
import GlassSurface from '@/components/ios/Glass'
import CoverArt from '@/components/ios/CoverArt'
import { getSourceColor } from '@/components/ios/sourceColor'
import { SkeletonBlock } from '@/components/ios/Skeleton'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { useSourceListI18n } from '@/components/SourceSelector'
import { useIsCollected } from '@/utils/hooks'
import { useI18n } from '@/lang'
import usePadMetrics from '@/utils/hooks/usePadMetrics'
import useIsPad from '@/utils/hooks/useIsPad'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
import { getBoardsList } from '@/core/leaderboard'
import leaderboardState, { type BoardItem } from '@/store/leaderboard/state'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'
import { handleCollect, handlePlay } from '../listAction'
import { getBoardDescription } from '../boardInfo'

interface BoardEntry {
  board: BoardItem
  index: number
  desc: string
}

const renderRankBars = (bars: Array<{ width: number, height: number }>, paddingVertical: number, paddingHorizontal: number) => (
  <View style={{
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    paddingVertical,
    paddingHorizontal,
  }}>
    {bars.map((bar, index) => (
      <View
        key={index}
        style={{
          width: bar.width,
          height: bar.height,
          borderRadius: 2,
          backgroundColor: 'rgba(28, 28, 30, 0.55)',
        }}
      />
    ))}
  </View>
)

const MINI_BARS = [
  { width: 2.2, height: 7 },
  { width: 2.2, height: 13 },
  { width: 2.2, height: 9 },
]
const HIT_BARS = [
  { width: 3, height: 9 },
  { width: 3, height: 17 },
  { width: 3, height: 12 },
]

/** 榜单渐变图标：与原型 .rank-mini-ic / .rank-hit-ic 的三根柱状条一致 */
const RankGlyph = memo(({ index, size, radius, paddingVertical, paddingHorizontal, bars }: {
  index: number
  size: number
  radius: number
  paddingVertical: number
  paddingHorizontal: number
  bars: Array<{ width: number, height: number }>
}) => {
  return (
    <CoverArt seed={index} width={size} height={size} radius={radius} dimInDark={false}>
      {renderRankBars(bars, paddingVertical, paddingHorizontal)}
    </CoverArt>
  )
})

/** 排行榜搜索框：玻璃胶囊 + 搜索图标 + 清空按钮（原型 .rank-search） */
const RankSearchBar = memo(({ value, onChangeText, placeholder, isPad }: {
  value: string
  onChangeText: (text: string) => void
  placeholder: string
  isPad: boolean
}) => {
  const t = useI18n()
  const { colors, accent, hairline } = useIOSTheme()
  const inputRef = useRef<TextInput>(null)

  return (
    <GlassSurface
      radius={999}
      intensity="regular"
      shadow="chip"
      style={{ height: 46, borderWidth: hairline, borderColor: colors.rowSeparator }}
      contentStyle={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 15, paddingRight: 7 }}
    >
      <IOSIcon name="search-2" size={17} color={colors.tertiaryLabel} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholderText}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={() => {
          Keyboard.dismiss()
          inputRef.current?.blur()
        }}
        blurOnSubmit
        selectionColor={accent}
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          paddingVertical: 0,
          paddingHorizontal: 0,
          fontSize: isPad ? 13.5 : 15,
          color: colors.label,
        }}
      />
      {value
        ? (
            <Pressable
              onPress={() => {
                onChangeText('')
                inputRef.current?.focus()
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('leaderboard_clear_search')}
              style={({ pressed }) => ({
                width: 28,
                height: 28,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? colors.press : 'transparent',
              })}
            >
              <IOSText size={18} color={colors.secondaryLabel} style={{ lineHeight: 20 }}>×</IOSText>
            </Pressable>
          )
        : null}
    </GlassSurface>
  )
})

const SectionHead = memo(({ title, pagePadding, isPad }: {
  title: string
  pagePadding: number
  isPad: boolean
}) => {
  return (
    <View style={{
      paddingHorizontal: pagePadding,
      marginTop: isPad ? 26 : 22,
      marginBottom: isPad ? 13 : 10,
    }}>
      <IOSText
        size={isPad ? 17 : 20}
        weight="700"
        numberOfLines={1}
        style={{ letterSpacing: -0.2 }}
      >{title}</IOSText>
    </View>
  )
})

const RankBigCard = memo(({ board, index, width, source, desc, isPad }: {
  board: BoardItem
  index: number
  width: number
  source: LX.OnlineSource
  desc: string
  isPad: boolean
}) => {
  const t = useI18n()
  const { accent, hairline } = useIOSTheme()
  const collected = useIsCollected([`board__${board.id}`, board.id])
  const cardHeight = isPad ? 108 : 112
  const cardRadius = isPad ? 25 : 26
  const actionSize = isPad ? 30 : 32
  const openDetail = () => {
    Keyboard.dismiss()
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushLeaderboardDetailScreen(componentId, {
      boardId: board.id,
      name: board.name,
      source,
      desc,
      colorIndex: index,
    })
  }
  const actionStyle = (pressed: boolean) => ({
    width: actionSize,
    height: actionSize,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    opacity: pressed ? 0.5 : 1,
    transform: [{ scale: pressed ? 0.88 : 1 }],
  })

  return (
    <View style={{
      width,
      height: cardHeight,
      borderRadius: cardRadius,
      shadowColor: '#141428',
      shadowOpacity: 0.08,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    }}>
      <Pressable
        onPress={openDetail}
        accessibilityRole="button"
        accessibilityLabel={board.name}
        style={({ pressed }) => ({
          flex: 1,
          borderRadius: cardRadius,
          overflow: 'hidden',
          transform: [{ scale: pressed ? 0.97 : 1 }],
        })}
      >
        <CoverArt seed={index} radius={cardRadius} style={{ width: '100%', height: '100%' }}>
          <View style={{
            flex: 1,
            justifyContent: 'space-between',
            paddingVertical: isPad ? 13 : 12,
            paddingLeft: isPad ? 16 : 15,
            paddingRight: isPad ? 42 : 40,
          }}>
            <IOSText
              size={isPad ? 20 : 19}
              weight="800"
              color="#1C1C1E"
              numberOfLines={1}
              allowFontScaling={false}
              style={{ letterSpacing: -0.35, lineHeight: isPad ? 26 : 24 }}
            >{board.name}</IOSText>
            <IOSText
              size={isPad ? 11.5 : 11}
              color="#1C1C1E"
              numberOfLines={1}
              allowFontScaling={false}
              style={{ opacity: 0.64, lineHeight: isPad ? 16 : 15 }}
            >{desc}</IOSText>
          </View>
        </CoverArt>
      </Pressable>

      <Pressable
        onPress={() => { void handleCollect(board.id, board.name, source) }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('collect')}
        style={({ pressed }) => [actionStyle(pressed), {
          position: 'absolute',
          top: isPad ? 4 : 3,
          right: isPad ? 6 : 5,
          zIndex: 2,
        }]}
      >
        <IOSHeart size={16} color={collected ? accent : '#1C1C1E'} filled={collected} />
      </Pressable>
      <Pressable
        onPress={() => { void handlePlay(board.id) }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('play_all')}
        style={({ pressed }) => [actionStyle(pressed), {
          position: 'absolute',
          bottom: isPad ? 4 : 3,
          right: isPad ? 6 : 5,
          zIndex: 2,
        }]}
      >
        <IOSIcon name="play" size={16} color="#1C1C1E" />
      </Pressable>
      <View pointerEvents="none" style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        borderRadius: cardRadius,
        borderWidth: hairline,
        borderColor: 'rgba(255, 255, 255, 0.6)',
      }} />
    </View>
  )
})

const RankMiniCard = memo(({ entry, width, source, isPad }: {
  entry: BoardEntry
  width: number
  source: LX.OnlineSource
  isPad: boolean
}) => {
  const { colors, hairline } = useIOSTheme()
  const openDetail = () => {
    Keyboard.dismiss()
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushLeaderboardDetailScreen(componentId, {
      boardId: entry.board.id,
      name: entry.board.name,
      source,
      desc: entry.desc,
      colorIndex: entry.index,
    })
  }
  return (
    <Pressable
      onPress={openDetail}
      accessibilityRole="button"
      accessibilityLabel={entry.board.name}
      style={({ pressed }) => ({
        width,
        height: isPad ? 46 : 48,
        borderRadius: isPad ? 14 : 15,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: pressed ? colors.press : colors.solidCard,
        borderWidth: hairline,
        borderColor: colors.rowSeparator,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <RankGlyph index={entry.index} size={26} radius={8} paddingVertical={5} paddingHorizontal={6} bars={MINI_BARS} />
      <IOSText
        size={isPad ? 12.5 : 13.5}
        weight="600"
        color={colors.label}
        numberOfLines={1}
        style={{ flex: 1, minWidth: 0 }}
      >{entry.board.name}</IOSText>
    </Pressable>
  )
})

const RankSearchHit = memo(({ entry, source, isPad }: {
  entry: BoardEntry
  source: LX.OnlineSource
  isPad: boolean
}) => {
  const { colors } = useIOSTheme()
  const openDetail = () => {
    Keyboard.dismiss()
    const componentId = commonState.componentIds.home
    if (!componentId) return
    navigations.pushLeaderboardDetailScreen(componentId, {
      boardId: entry.board.id,
      name: entry.board.name,
      source,
      desc: entry.desc,
      colorIndex: entry.index,
    })
  }
  return (
    <Pressable
      onPress={openDetail}
      accessibilityRole="button"
      accessibilityLabel={entry.board.name}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        paddingVertical: 10,
        paddingHorizontal: isPad ? 10 : 9,
        borderRadius: isPad ? 15 : 16,
        backgroundColor: pressed ? colors.press : 'transparent',
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <RankGlyph index={entry.index} size={38} radius={11} paddingVertical={7} paddingHorizontal={9} bars={HIT_BARS} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <IOSText size={isPad ? 14 : 14.5} weight="600" numberOfLines={1} style={{ lineHeight: 19 }}>{entry.board.name}</IOSText>
        <IOSText size={isPad ? 11.5 : 12} color={colors.tertiaryLabel} numberOfLines={1} style={{ marginTop: 3, lineHeight: 15 }}>
          {entry.desc}
        </IOSText>
      </View>
    </Pressable>
  )
})

const RankEmpty = memo(({ icon, title, desc, isPad }: {
  icon: string
  title: string
  desc: string
  isPad: boolean
}) => {
  const { colors, hairline } = useIOSTheme()
  return (
    <View style={{
      alignItems: 'center',
      justifyContent: 'center',
      gap: isPad ? 7 : 6,
      paddingVertical: isPad ? 48 : 42,
      paddingHorizontal: 18,
      borderRadius: 24,
      backgroundColor: colors.solidCard,
      borderWidth: hairline,
      borderColor: colors.rowSeparator,
    }}>
      <IOSIcon name={icon} size={isPad ? 28 : 26} color={colors.tertiaryLabel} style={{ opacity: 0.5, marginBottom: 2 }} />
      <IOSText size={isPad ? 14 : 15} weight="600" color={colors.secondaryLabel} style={{ textAlign: 'center' }}>{title}</IOSText>
      <IOSText size={12} color={colors.tertiaryLabel} style={{ textAlign: 'center', lineHeight: 17 }}>{desc}</IOSText>
    </View>
  )
})

/**
 * iOS 排行榜页（原型 ios26/index.html + tablet.html 最新版）：
 * 标题 + 音源胶囊 + 搜索框 + 热门榜单大卡（播放全部 / 收藏）+ 其他榜单迷你卡；
 * 搜索时切换为榜单搜索结果列表；点击榜单进入榜单详情页。
 */
export default () => {
  const { pagePadding, titleSize } = usePadMetrics()
  const isPad = useIsPad()
  const t = useI18n()
  const bottomInset = useIOSHomeBottomInset()
  const [contentWidth, setContentWidth] = useState(0)
  const [source, setSource] = useState<LX.OnlineSource>('kw')
  const [boards, setBoards] = useState<BoardItem[]>([])
  const [boardsLoading, setBoardsLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [popoverVisible, setPopoverVisible] = useState(false)
  const sourceAnchorRef = useRef<View>(null)
  const requestIdRef = useRef(0)
  const unmountedRef = useRef(false)

  const sourceList = useSourceListI18n(leaderboardState.sources)
  const sourceLabel = sourceList.find(item => item.action == source)?.label ?? source

  const loadBoards = useCallback((nextSource: LX.OnlineSource) => {
    const requestId = ++requestIdRef.current
    setBoardsLoading(true)
    setBoards([])
    void getBoardsList(nextSource).then(list => {
      if (requestId != requestIdRef.current || unmountedRef.current) return
      setBoards(list)
      setBoardsLoading(false)
    }).catch(() => {
      if (requestId != requestIdRef.current || unmountedRef.current) return
      setBoards([])
      setBoardsLoading(false)
    })
  }, [])

  useEffect(() => {
    unmountedRef.current = false
    let cancelled = false
    void getLeaderboardSetting().then(({ source: savedSource }) => {
      if (cancelled) return
      setSource(savedSource)
      loadBoards(savedSource)
    })
    return () => {
      cancelled = true
      unmountedRef.current = true
    }
  }, [loadBoards])

  const handleSourceChange = (nextSource: LX.OnlineSource) => {
    if (nextSource == source) return
    setSource(nextSource)
    setKeyword('')
    void saveLeaderboardSetting({ source: nextSource })
    loadBoards(nextSource)
  }

  const entries = useMemo<BoardEntry[]>(() => {
    return boards.map((board, index) => ({
      board,
      index,
      desc: getBoardDescription(board.name, t('leaderboard_default_desc')),
    }))
  }, [boards, t])

  const query = keyword.trim().toLowerCase()
  const hits = useMemo(() => {
    if (!query) return []
    return entries.filter(entry => `${entry.board.name} ${entry.desc}`.toLowerCase().includes(query))
  }, [entries, query])

  const sourceItems = useMemo(() => sourceList.map(item => ({
    key: item.action,
    label: item.label,
    color: getSourceColor(item.action),
    selected: item.action == source,
  })), [sourceList, source])

  const gridColumns = isPad ? 4 : 2
  const gridGap = 14
  const cardWidth = contentWidth > 0
    ? (contentWidth - pagePadding * 2 - gridGap * (gridColumns - 1)) / gridColumns
    : 0
  const miniColumns = isPad && contentWidth > 0
    ? Math.max(1, Math.floor((contentWidth - pagePadding * 2 + 10) / (150 + 10)))
    : 2
  const miniWidth = contentWidth > 0
    ? (contentWidth - pagePadding * 2 - 10 * (miniColumns - 1)) / miniColumns
    : 0

  const sourcePill = (
    <IOSSourcePill
      source={source}
      label={sourceLabel}
      anchorRef={sourceAnchorRef}
      onPress={() => { setPopoverVisible(true) }}
      open={popoverVisible}
      disabled={!sourceList.length}
    />
  )

  const header = (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: pagePadding,
      paddingTop: 4,
    }}>
      <IOSText
        size={titleSize}
        weight="700"
        style={{ flex: 1, letterSpacing: isPad ? -1.2 : -0.4 }}
      >{t('nav_top')}</IOSText>
      {sourcePill}
    </View>
  )

  const renderBody = () => {
    if (contentWidth <= 0) return null

    if (boardsLoading && !boards.length) {
      return (
        <View>
          <SectionHead title={t('leaderboard_hot_title')} pagePadding={pagePadding} isPad={isPad} />
          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: gridGap,
            paddingHorizontal: pagePadding,
          }}>
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonBlock
                key={`rank_skeleton_${index}`}
                style={{ width: cardWidth, height: isPad ? 108 : 112 }}
                radius={isPad ? 25 : 26}
              />
            ))}
          </View>
        </View>
      )
    }

    if (!boards.length) {
      return (
        <View style={{ paddingHorizontal: pagePadding, marginTop: isPad ? 0 : 20 }}>
          <RankEmpty
            icon="pad-bars"
            title={t('leaderboard_empty_title')}
            desc={t('leaderboard_empty_desc', { name: sourceLabel })}
            isPad={isPad}
          />
        </View>
      )
    }

    if (query) {
      return (
        <View>
          <SectionHead
            title={t('leaderboard_search_result')}
            pagePadding={pagePadding}
            isPad={isPad}
          />
          {hits.length
            ? (
                <View style={{ paddingHorizontal: pagePadding, gap: isPad ? 5 : 6 }}>
                  {hits.map(entry => (
                    <RankSearchHit key={entry.board.id} entry={entry} source={source} isPad={isPad} />
                  ))}
                </View>
              )
            : (
                <View style={{ paddingHorizontal: pagePadding }}>
                  <RankEmpty
                    icon="search-2"
                    title={t('leaderboard_search_empty')}
                    desc={t('leaderboard_search_empty_desc')}
                    isPad={isPad}
                  />
                </View>
              )}
        </View>
      )
    }

    const hotEntries = entries.slice(0, 4)
    const otherEntries = entries.slice(4)

    return (
      <View>
        <SectionHead
          title={t('leaderboard_hot_title')}
          pagePadding={pagePadding}
          isPad={isPad}
        />
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gridGap,
          paddingHorizontal: pagePadding,
        }}>
          {hotEntries.map(entry => (
            <RankBigCard
              key={entry.board.id}
              board={entry.board}
              index={entry.index}
              width={cardWidth}
              source={source}
              desc={entry.desc}
              isPad={isPad}
            />
          ))}
        </View>
        {otherEntries.length
          ? (
              <>
                <SectionHead
                  title={t('leaderboard_other_title')}
                  pagePadding={pagePadding}
                  isPad={isPad}
                />
                <View style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 10,
                  paddingHorizontal: pagePadding,
                }}>
                  {otherEntries.map(entry => (
                    <RankMiniCard
                      key={entry.board.id}
                      entry={entry}
                      width={miniWidth}
                      source={source}
                      isPad={isPad}
                    />
                  ))}
                </View>
              </>
            )
          : null}
      </View>
    )
  }

  return (
    <View style={{ flex: 1 }} onLayout={e => {
      const width = e.nativeEvent.layout.width
      if (width > 0 && Math.abs(width - contentWidth) > 0.5) setContentWidth(width)
    }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomInset + 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={() => { Keyboard.dismiss() }}
      >
        <Pressable onPress={() => { Keyboard.dismiss() }} accessible={false}>
          {header}
        </Pressable>
        {boardsLoading || boards.length
          ? (
              <View style={{
                paddingHorizontal: pagePadding,
                marginTop: isPad ? 18 : 16,
              }}>
                <RankSearchBar
                  value={keyword}
                  onChangeText={setKeyword}
                  placeholder={t('leaderboard_search_placeholder')}
                  isPad={isPad}
                />
              </View>
            )
          : null}
        <Pressable onPress={() => { Keyboard.dismiss() }} accessible={false} style={{ flexGrow: 1 }}>
          {renderBody()}
        </Pressable>
      </ScrollView>

      <IOSPopover
        visible={popoverVisible}
        anchorRef={sourceAnchorRef}
        items={sourceItems}
        onClose={() => { setPopoverVisible(false) }}
        onSelect={key => {
          setPopoverVisible(false)
          handleSourceChange(key as LX.OnlineSource)
        }}
      />
    </View>
  )
}
