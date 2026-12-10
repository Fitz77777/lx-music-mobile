import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject } from 'react'
import { Pressable, ScrollView, View, type View as ViewType } from 'react-native'

import MusicList, { type MusicListType } from '../MusicList'
import { getLeaderboardSetting, saveLeaderboardSetting } from '@/utils/data'
import { getBoardsList } from '@/core/leaderboard'
import { handleCollect, handlePlay } from '../listAction'
import boardState, { type BoardItem } from '@/store/leaderboard/state'
import IOSBottomSheet from '@/components/ios/BottomSheet'
import IOSIcon from '@/components/ios/Icon'
import IOSSearchBar from '@/components/ios/SearchBar'
import IOSText from '@/components/ios/Text'
import IOSSourcePill from '@/components/ios/SourcePill'
import IOSPopover from '@/components/ios/Popover'
import CoverArt from '@/components/ios/CoverArt'
import { getSourceColor } from '@/components/ios/sourceColor'
import { useSourceListI18n } from '@/components/SourceSelector'
import leaderboardState from '@/store/leaderboard/state'
import ListMenu, { type ListMenuType, type Position } from '../BoardsList/ListMenu'
import { useI18n } from '@/lang'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useKeyboard } from '@/utils/hooks'
import usePadMetrics from '@/utils/hooks/usePadMetrics'
import useIsPad from '@/utils/hooks/useIsPad'
import { SkeletonBlock } from '@/components/ios/Skeleton'

interface BoardsSheetProps {
  onSelect: (id: string) => void
  onPlay: (id: string) => void
  onCollect: (id: string, name: string) => void
}
interface BoardsSheetType {
  setList: (list: BoardItem[], activeId: string) => void
  show: () => void
  hide: () => void
}

const CELL_HEIGHT = 50
const CELL_GAP = 9
const CELL_RADIUS = 12
const GRID_MAX_HEIGHT = 300
/** 键盘弹出时压缩网格，避免面板顶到状态栏 */
const GRID_MAX_HEIGHT_WITH_KEYBOARD = 150

/**
 * iOS「全部榜单」面板：搜索框 + 双列网格 + 当前项打勾（原型 .sheet.tall）。
 * 榜单数量多，用搜索定位；面板中的操作菜单与抽屉版保持一致。
 */
const BoardsSheet = forwardRef<BoardsSheetType, BoardsSheetProps>(({ onSelect, onPlay, onCollect }, ref) => {
  const t = useI18n()
  const { colors, spacing } = useIOSTheme()
  const { keyboardShown } = useKeyboard()
  const [visible, setVisible] = useState(false)
  const [list, setList] = useState<BoardItem[]>([])
  const [activeId, setActiveId] = useState('')
  const [keyword, setKeyword] = useState('')
  const [width, setWidth] = useState(0)
  const [longPressIndex, setLongPressIndex] = useState(-1)
  const scrollRef = useRef<ScrollView>(null)
  const listMenuRef = useRef<ListMenuType>(null)
  const activeIndexRef = useRef(-1)

  const filtered = useMemo(() => {
    const key = keyword.trim().toLowerCase()
    if (!key) return list
    return list.filter(item => item.name.toLowerCase().includes(key))
  }, [list, keyword])

  const cellWidth = width > 0 ? (width - CELL_GAP) / 2 : 0
  const gridMaxHeight = keyboardShown ? GRID_MAX_HEIGHT_WITH_KEYBOARD : GRID_MAX_HEIGHT

  useImperativeHandle(ref, () => ({
    setList(nextList, nextActiveId) {
      setList(nextList)
      setActiveId(nextActiveId)
      activeIndexRef.current = nextList.findIndex(item => item.id == nextActiveId)
    },
    show() {
      setKeyword('')
      setVisible(true)
    },
    hide() {
      setVisible(false)
    },
  }))

  // 打开面板时把当前榜单滚到可视区域中间
  useEffect(() => {
    if (!visible || activeIndexRef.current < 0 || !cellWidth) return
    const timer = setTimeout(() => {
      const row = Math.floor(activeIndexRef.current / 2)
      scrollRef.current?.scrollTo({
        y: Math.max(0, row * (CELL_HEIGHT + CELL_GAP) - gridMaxHeight / 2 + CELL_HEIGHT),
        animated: false,
      })
    }, 360)
    return () => {
      clearTimeout(timer)
    }
  }, [visible, cellWidth, gridMaxHeight])

  const handleLongPress = (item: BoardItem, index: number, rowRef: RefObject<ViewType>) => {
    setLongPressIndex(index)
    rowRef.current?.measureInWindow((x, y, w, h) => {
      const position: Position = { x: Math.ceil(x), y: Math.ceil(y), w: Math.ceil(w), h: Math.ceil(h) }
      listMenuRef.current?.show({ listId: item.id, name: item.name, index }, position)
    })
  }

  return (
    <>
      <IOSBottomSheet
        visible={visible}
        onClose={() => { setVisible(false) }}
        title={t('nav_top')}
      >
        <View style={{ marginBottom: spacing.md }}>
          <IOSSearchBar
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('leaderboard_search_placeholder')}
          />
        </View>
        <View onLayout={e => { setWidth(e.nativeEvent.layout.width) }}>
          <ScrollView
            ref={scrollRef}
            style={{ maxHeight: gridMaxHeight }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {
              filtered.length
                ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                      {
                        filtered.map((item, index) => {
                          const active = item.id == activeId
                          return (
                            <BoardCell
                              key={item.id}
                              item={item}
                              index={index}
                              width={cellWidth}
                              active={active}
                              highlight={index == longPressIndex}
                              pressedBackground={colors.secondaryFill}
                              onPress={() => {
                                onSelect(item.id)
                                setVisible(false)
                              }}
                              onLongPress={handleLongPress}
                            />
                          )
                        })
                      }
                    </View>
                  )
                : (
                    <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                      <IOSText variant="body" color={colors.secondaryLabel}>{t('leaderboard_search_empty')}</IOSText>
                    </View>
                  )
            }
          </ScrollView>
        </View>
      </IOSBottomSheet>
      <ListMenu
        ref={listMenuRef}
        onHideMenu={() => { setLongPressIndex(-1) }}
        onPlay={({ listId }) => { onPlay(listId) }}
        onCollect={({ listId, name }) => { onCollect(listId, name) }}
      />
    </>
  )
})
BoardsSheet.displayName = 'BoardsSheet'

/** 单个榜单格子（原型 .rk-cell） */
const BoardCell = ({ item, index, width, active, highlight, pressedBackground, onPress, onLongPress }: {
  item: BoardItem
  index: number
  width: number
  active: boolean
  highlight: boolean
  pressedBackground: string
  onPress: () => void
  onLongPress: (item: BoardItem, index: number, rowRef: RefObject<ViewType>) => void
}) => {
  const { colors, accent, withAlpha } = useIOSTheme()
  const rowRef = useRef<ViewType>(null)

  return (
    <Pressable
      ref={rowRef}
      onPress={onPress}
      onLongPress={() => { onLongPress(item, index, rowRef) }}
      style={({ pressed }) => ({
        width,
        height: CELL_HEIGHT,
        borderRadius: CELL_RADIUS,
        paddingHorizontal: 12,
        justifyContent: 'center',
        marginBottom: CELL_GAP,
        backgroundColor: active
          ? withAlpha(accent, 0.12)
          : pressed || highlight
            ? pressedBackground
            : colors.tertiaryFill,
      })}
    >
      <IOSText
        variant="subheadline"
        weight={active ? '600' : '400'}
        color={active ? accent : colors.label}
        numberOfLines={1}
        style={{ paddingRight: active ? 16 : 0 }}
      >{item.name}</IOSText>
      {active
        ? <IOSIcon name="checkbox-marked" size={13} color={accent} style={{ position: 'absolute', top: 8, right: 9 }} />
        : null}
    </Pressable>
  )
}

/**
 * iOS 排行榜页：标题栏 + 快捷榜单 chips + 歌曲列表，
 * 「全部榜单」通过底部面板选择（原型排行榜页）。
 */
export default () => {
  const { pagePadding, titleSize } = usePadMetrics()
  const isPad = useIsPad()
  // 榜单卡片网格：原型 .rank-grid（auto-fill minmax(176px,1fr)），平板上按宽度自适应
  const [gridWidth, setGridWidth] = useState(0)
  const gridColumns = useMemo(() => {
    if (!isPad || gridWidth <= 0) return 2
    return Math.max(2, Math.min(5, Math.floor((gridWidth - 40 + 13) / (176 + 13))))
  }, [gridWidth, isPad])
  const gridItemWidth = isPad && gridWidth > 0
    ? (gridWidth - 40 - 13 * (gridColumns - 1)) / gridColumns
    : 0
  const t = useI18n()
  const { accent } = useIOSTheme()
  const musicListRef = useRef<MusicListType>(null)
  const boardsSheetRef = useRef<BoardsSheetType>(null)
  const boardMenuRef = useRef<ListMenuType>(null)
  const boardCardRefs = useRef<Record<string, ViewType | null>>({})
  const sourceAnchorRef = useRef<ViewType>(null)
  const boundInfo = useRef<{ source: LX.OnlineSource, id: string | null }>({ source: 'kw', id: null })
  const [source, setSource] = useState<LX.OnlineSource>('kw')
  const [boards, setBoards] = useState<BoardItem[]>([])
  const [activeBoardId, setActiveBoardId] = useState('')
  const [popoverVisible, setPopoverVisible] = useState(false)
  const [boardsLoading, setBoardsLoading] = useState(false)

  const sourceList = useSourceListI18n(leaderboardState.sources)
  const sourceLabel = sourceList.find(item => item.action == source)?.label ?? ''
  const activeBoardName = boards.find(item => item.id == activeBoardId)?.name ?? ''

  const resolveBoardId = (list: BoardItem[], boardId: string | null) => {
    if (!list.length) return null
    return list.some(item => item.id == boardId) ? boardId : list[0].id
  }

  const loadBoards = (nextSource: LX.OnlineSource, preferredId: string | null) => {
    boundInfo.current.source = nextSource
    setBoardsLoading(true)
    void getBoardsList(nextSource).then(list => {
      const id = resolveBoardId(list, preferredId)
      if (!id) {
        setBoardsLoading(false)
        return
      }
      boundInfo.current.id = id
      setBoards(list)
      setActiveBoardId(id)
      setBoardsLoading(false)
      boardsSheetRef.current?.setList(list, id)
      musicListRef.current?.loadList(nextSource, id)
      void saveLeaderboardSetting({ source: nextSource, boardId: id })
    }).catch(() => {
      setBoardsLoading(false)
    })
  }

  const selectBoard = (id: string) => {
    boundInfo.current.id = id
    setActiveBoardId(id)
    musicListRef.current?.loadList(boundInfo.current.source, id)
    void saveLeaderboardSetting({ source: boundInfo.current.source, boardId: id })
  }

  const handleSourceChange = (nextSource: LX.OnlineSource) => {
    if (nextSource == source) return
    setSource(nextSource)
    setBoards([])
    setActiveBoardId('')
    loadBoards(nextSource, null)
  }

  const onShowBound = () => {
    boardsSheetRef.current?.setList(boards, activeBoardId)
    boardsSheetRef.current?.show()
  }

  const onPlay = (id: string) => {
    boundInfo.current.id = id
    // 当前榜单直接用已加载的歌曲；其它榜单让 handlePlay 重新拉取，避免播错榜单
    void handlePlay(id, id == activeBoardId ? boardState.listDetailInfo.list : undefined)
  }
  const onCollect = (id: string, name: string) => {
    boundInfo.current.id = id
    void handleCollect(id, name, boundInfo.current.source)
  }

  const handleBoardLongPress = (board: BoardItem, index: number) => {
    boardCardRefs.current[board.id]?.measureInWindow((x, y, w, h) => {
      const position: Position = { x: Math.ceil(x), y: Math.ceil(y), w: Math.ceil(w), h: Math.ceil(h) }
      boardMenuRef.current?.show({ listId: board.id, name: board.name, index }, position)
    })
  }

  useEffect(() => {
    const handleShowBoards = () => {
      boardsSheetRef.current?.setList(boards, activeBoardId)
      boardsSheetRef.current?.show()
    }
    global.app_event.on('showLeaderboardBoards', handleShowBoards)
    return () => {
      global.app_event.off('showLeaderboardBoards', handleShowBoards)
    }
  }, [boards, activeBoardId])

  useEffect(() => {
    void getLeaderboardSetting().then(({ source, boardId }) => {
      setSource(source)
      loadBoards(source, boardId)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sourceItems = useMemo(() => sourceList.map(item => ({
    key: item.action,
    label: item.label,
    color: getSourceColor(item.action),
    selected: item.action == source,
  })), [sourceList, source])

  const header = (
    <View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: pagePadding,
        paddingTop: 4,
      }}>
        <IOSText size={titleSize} weight="700" style={{ flex: 1, letterSpacing: -0.4 }}>{t('nav_top')}</IOSText>
        <IOSSourcePill
          source={source}
          label={sourceLabel}
          anchorRef={sourceAnchorRef}
          onPress={() => { setPopoverVisible(true) }}
          onLongPress={onShowBound}
          open={popoverVisible}
          disabled={!sourceList.length}
        />
      </View>

      <View
        onLayout={e => { setGridWidth(e.nativeEvent.layout.width) }}
        style={[
          { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, marginTop: 18 },
          isPad ? { columnGap: 13, rowGap: 14 } : { justifyContent: 'space-between' },
        ]}
      >
        {
          boardsLoading && !boards.length
            ? Array.from({ length: 6 }).map((_, index) => (
                <View
                  key={`board_skeleton_${index}`}
                  style={{
                    width: isPad && gridItemWidth > 0 ? gridItemWidth : '47.5%',
                    marginBottom: isPad ? 0 : 14,
                  }}
                >
                  <SkeletonBlock
                    style={{ width: '100%', height: isPad ? 138 : 120 }}
                    radius={isPad ? 25 : 22}
                  />
                </View>
            ))
            : (isPad ? boards.slice(0, gridColumns * 2) : boards.slice(0, 6)).map((board, index) => {
                const active = board.id == activeBoardId
                return (
              <Pressable
                key={board.id}
                ref={el => { boardCardRefs.current[board.id] = el }}
                onPress={() => { selectBoard(board.id) }}
                onLongPress={() => { handleBoardLongPress(board, index) }}
                delayLongPress={420}
                style={({ pressed }) => ({
                  width: isPad && gridItemWidth > 0 ? gridItemWidth : '47.5%',
                  marginBottom: isPad ? 0 : 14,
                  opacity: pressed ? 0.85 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}
              >
                <CoverArt seed={index} radius={isPad ? 25 : 22} style={{ width: '100%', height: isPad ? 138 : 120 }}>
                  <View style={{ flex: 1, padding: 16, justifyContent: 'flex-end' }}>
                    <IOSText size={18} weight="700" numberOfLines={1} color="#1C1C1E">{board.name}</IOSText>
                    <IOSText size={11} color="rgba(28,28,30,0.55)" numberOfLines={1} style={{ marginTop: 3 }}>
                      {sourceLabel} · {t('leaderboard_update_daily')}
                    </IOSText>
                  </View>
                  {active
                    ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: isPad ? 25 : 22, borderWidth: 2, borderColor: '#FFFFFF' }} />
                    : null}
                </CoverArt>
              </Pressable>
                )
              })
        }
      </View>

      <View style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 8,
        marginBottom: 4,
      }}>
        <IOSText size={20} weight="700" numberOfLines={1} style={{ flex: 1 }}>
          {sourceLabel}{activeBoardName ? ` · ${activeBoardName}` : ''}
        </IOSText>
        <Pressable onPress={onShowBound} hitSlop={8}>
          <IOSText size={14} weight="500" color={accent}>{t('leaderboard_all')} ›</IOSText>
        </Pressable>
      </View>
    </View>
  )

  return (
    <View style={{ flex: 1 }}>
      <MusicList ref={musicListRef} ListHeaderComponent={header} />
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
      <BoardsSheet
        ref={boardsSheetRef}
        onSelect={selectBoard}
        onPlay={onPlay}
        onCollect={onCollect}
      />
      <ListMenu
        ref={boardMenuRef}
        onHideMenu={() => {}}
        onPlay={({ listId }) => { onPlay(listId) }}
        onCollect={({ listId, name }) => { onCollect(listId, name) }}
      />
    </View>
  )
}
