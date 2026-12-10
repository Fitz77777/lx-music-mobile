import { useMemo, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { FlatList, type FlatListProps, Platform, RefreshControl, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'

// import { useMusicList } from '@/store/list/hook'
import ListItem, { ITEM_HEIGHT } from './ListItem'
import { createStyle, getIndexColumnWidth, getRowInfo, type RowInfoType } from '@/utils/tools'
import type { Position } from './ListMenu'
import type { SelectMode } from './MultipleModeBar'
import { useTheme } from '@/store/theme/hook'
import settingState from '@/store/setting/state'
import { MULTI_SELECT_BAR_HEIGHT } from './MultipleModeBar'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { handlePlay } from './listAction'
import { useSettingValue } from '@/store/setting/hook'
import { useIOSHomeBottomInset } from '@/theme/ios/useIOSBottomInset'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { SkeletonSongRow } from '@/components/ios/Skeleton'

type FlatListType = FlatListProps<LX.Music.MusicInfoOnline>

export type {
  RowInfoType,
}

export interface ListProps {
  onShowMenu: (musicInfo: LX.Music.MusicInfoOnline, index: number, position: Position) => void
  onMuiltSelectMode: () => void
  onSelectAll: (isAll: boolean) => void
  /** 已选数量变化（用于底部操作条的计数与置灰） */
  onSelectChange?: (count: number) => void
  onRefresh: () => void
  onLoadMore: () => void
  onPlayList?: (index: number) => void
  progressViewOffset?: number
  ListHeaderComponent?: FlatListType['ListEmptyComponent']
  checkHomePagerIdle: boolean
  rowType?: RowInfoType
  showCover?: boolean
  /** 歌曲行合并进同一个圆角卡片（歌单详情） */
  carded?: boolean
  onScroll?: (offsetY: number) => void
  /** 多选时顶部工具条占用的高度（列表据此在顶部留出空间） */
  multiSelectTopInset?: number
}
export interface ListType {
  setList: (list: LX.Music.MusicInfoOnline[], isAppend?: boolean) => void
  setIsMultiSelectMode: (isMultiSelectMode: boolean) => void
  setSelectMode: (mode: SelectMode) => void
  selectAll: (isAll: boolean) => void
  getSelectedList: () => LX.Music.MusicInfoOnline[]
  getList: () => LX.Music.MusicInfoOnline[]
  setStatus: (val: Status) => void
}
export type Status = 'loading' | 'refreshing' | 'end' | 'error' | 'idle'


const List = forwardRef<ListType, ListProps>(({
  onShowMenu,
  onMuiltSelectMode,
  onSelectAll,
  onSelectChange,
  onRefresh,
  onLoadMore,
  onPlayList,
  progressViewOffset,
  ListHeaderComponent,
  checkHomePagerIdle,
  rowType,
  showCover,
  carded = false,
  onScroll,
  multiSelectTopInset = 0,
}, ref) => {
  const t = useI18n()
  const theme = useTheme()
  const currentMusicId = usePlayerMusicInfo()?.id ?? null
  const bottomInset = useIOSHomeBottomInset()
  const flatListRef = useRef<FlatList>(null)
  const [currentList, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const isMultiSelectModeRef = useRef(false)
  const selectModeRef = useRef<SelectMode>('single')
  const prevSelectIndexRef = useRef(-1)
  const [selectedList, setSelectedList] = useState<LX.Music.MusicInfoOnline[]>([])
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList])
  const selectedListRef = useRef<LX.Music.MusicInfoOnline[]>([])
  const [visibleMultiSelect, setVisibleMultiSelect] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const rowInfo = useRef(getRowInfo(rowType))
  const isShowAlbumName = useSettingValue('list.isShowAlbumName')
  const isShowInterval = useSettingValue('list.isShowInterval')
  const sourceNameType = useSettingValue('common.sourceNameType')
  const indexWidth = getIndexColumnWidth(currentList.length)
  // const currentListIdRef = useRef('')
  // console.log('render music list')

  useImperativeHandle(ref, () => ({
    setList(list, isAppend) {
      setList(list)
      if (!isAppend && selectedListRef.current.length) {
        setSelectedList(selectedListRef.current = [])
        onSelectChange?.(0)
      }
    },
    setIsMultiSelectMode(isMultiSelectMode) {
      isMultiSelectModeRef.current = isMultiSelectMode
      if (!isMultiSelectMode) {
        prevSelectIndexRef.current = -1
        handleUpdateSelectedList([])
      }
      setVisibleMultiSelect(isMultiSelectMode)
    },
    setSelectMode(mode) {
      selectModeRef.current = mode
    },
    selectAll(isAll) {
      handleUpdateSelectedList(isAll ? [...currentList] : [])
    },
    getSelectedList() {
      return selectedListRef.current
    },
    getList() {
      return currentList
    },
    setStatus(val) {
      setStatus(val)
    },
  }))


  const handleUpdateSelectedList = (newList: LX.Music.MusicInfoOnline[]) => {
    if (selectedListRef.current.length && newList.length == currentList.length) onSelectAll(true)
    else if (selectedListRef.current.length == currentList.length) onSelectAll(false)
    selectedListRef.current = newList
    setSelectedList(newList)
    onSelectChange?.(newList.length)
  }
  const handleSelect = (item: LX.Music.MusicInfoOnline, pressIndex: number) => {
    let newList: LX.Music.MusicInfoOnline[]
    if (selectModeRef.current == 'single') {
      prevSelectIndexRef.current = pressIndex
      const index = selectedListRef.current.indexOf(item)
      if (index < 0) {
        newList = [...selectedListRef.current, item]
      } else {
        newList = [...selectedListRef.current]
        newList.splice(index, 1)
      }
    } else {
      if (selectedListRef.current.length) {
        const prevIndex = prevSelectIndexRef.current
        const currentIndex = pressIndex
        if (prevIndex == currentIndex) {
          newList = []
        } else if (currentIndex > prevIndex) {
          newList = currentList.slice(prevIndex, currentIndex + 1)
        } else {
          newList = currentList.slice(currentIndex, prevIndex + 1)
          newList.reverse()
        }
      } else {
        newList = [item]
        prevSelectIndexRef.current = pressIndex
      }
    }

    handleUpdateSelectedList(newList)
  }

  const handlePress = (item: LX.Music.MusicInfoOnline, index: number) => {
    requestAnimationFrame(() => {
      if (checkHomePagerIdle && !global.lx.homePagerIdle) return
      if (isMultiSelectModeRef.current) {
        handleSelect(item, index)
      } else {
        if (settingState.setting['list.isClickPlayList'] && onPlayList != null) {
          onPlayList(index)
        } else {
          // console.log(currentList[index])
          handlePlay(currentList[index])
        }
      }
    })
  }

  const handleLongPress = (item: LX.Music.MusicInfoOnline, index: number) => {
    if (isMultiSelectModeRef.current) return
    prevSelectIndexRef.current = index
    handleUpdateSelectedList([item])
    onMuiltSelectMode()
  }

  const handleLoadMore = () => {
    if (status != 'idle') return
    onLoadMore()
  }


  const renderItem: FlatListType['renderItem'] = ({ item, index }) => (
    <ListItem
      item={item}
      index={index}
      showCover={showCover}
      onPress={handlePress}
      onLongPress={handleLongPress}
      onShowMenu={onShowMenu}
      isSelected={selectedSet.has(item)}
      t={t}
      indexWidth={indexWidth}
      rowInfo={rowInfo.current}
      isShowAlbumName={isShowAlbumName}
      isShowInterval={isShowInterval}
      isFirst={index == 0}
      isLast={index == currentList.length - 1}
      carded={carded}
      multiSelect={visibleMultiSelect}
      isCurrent={currentMusicId == item.id}
      sourceNameType={sourceNameType}
    />
  )
  const emptyComponent = useMemo(() => {
    if (status != 'loading' || currentList.length) return null
    return (
      <View>
        {Array.from({ length: 8 }).map((_, index) => (
          <SkeletonSongRow key={`song_skeleton_${index}`} showCover={showCover ?? true} carded={carded} />
        ))}
      </View>
    )
  }, [status, currentList.length, showCover, carded])
  const getkey: FlatListType['keyExtractor'] = item => item.id
  const getItemLayout: FlatListType['getItemLayout'] = (data, index) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index }
  }
  const refreshControl = useMemo(() => (
    <RefreshControl
      colors={[theme['c-primary']]}
      // progressBackgroundColor={theme.primary}
      refreshing={status == 'refreshing'}
      onRefresh={onRefresh} />
  ), [status, onRefresh, theme])
  const footerComponent = useMemo(() => {
    let label: FooterLabel
    switch (status) {
      case 'refreshing': return null
      case 'loading':
        label = 'list_loading'
        break
      case 'end':
        label = 'list_end'
        break
      case 'error':
        label = 'list_error'
        break
      case 'idle':
        label = null
        break
    }
    return (
      <View style={{ width: '100%' }}>
        <Footer label={label} onLoadMore={onLoadMore} />
      </View>
    )
  }, [onLoadMore, status])


  const handleScrollEvent = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScroll?.(e.nativeEvent.contentOffset.y)
  }

  return (
    <FlatList
      ref={flatListRef}
      contentInsetAdjustmentBehavior="never"
      style={styles.list}
      data={currentList}
      numColumns={rowInfo.current.rowNum}
      horizontal={false}
      maxToRenderPerBatch={4}
      // updateCellsBatchingPeriod={80}
      windowSize={Platform.OS == 'android' ? 6 : 8}
      removeClippedSubviews={true}
      initialNumToRender={Platform.OS == 'android' ? 10 : 12}
      renderItem={renderItem}
      extraData={currentMusicId}
      keyExtractor={getkey}
      getItemLayout={getItemLayout}
      // onRefresh={onRefresh}
      // refreshing={refreshing}
      onEndReachedThreshold={0.5}
      onEndReached={handleLoadMore}
      progressViewOffset={progressViewOffset}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={emptyComponent}
      refreshControl={refreshControl}
      ListFooterComponent={footerComponent}
      // 键盘弹出时点击列表行：第一次点击收起键盘，第二次才触发行的 onPress，
      // 无法直接播放/跳转；这里用 handled 让点击直接生效，键盘由滚动/收起逻辑处理
      keyboardShouldPersistTaps="handled"
      onScroll={onScroll != null ? handleScrollEvent : undefined}
      scrollEventThrottle={16}
      contentContainerStyle={{
        // 没有列表头（例如搜索结果）时，多选工具条会直接压在第一行上，需要留出同高空间；
        // 有列表头时工具条浮在头部上方/内容之上，不额外顶开布局
        paddingTop: (carded ? 4 : 0) + (visibleMultiSelect && !ListHeaderComponent ? multiSelectTopInset : 0),
        // 推入页同样要给底部迷你播放器留出空间；多选时迷你播放器让位，只需给批量操作条留位置
        paddingBottom: visibleMultiSelect ? MULTI_SELECT_BAR_HEIGHT + 8 : bottomInset,
      }}
    />
  )
})

type FooterLabel = 'list_loading' | 'list_end' | 'list_error' | null
const Footer = ({ label, onLoadMore }: {
  label: FooterLabel
  onLoadMore: () => void
}) => {
  const theme = useTheme()
  const t = useI18n()
  const handlePress = () => {
    if (label != 'list_error') return
    onLoadMore()
  }
  return (
    label
      ? (
          <View>
            <Text onPress={handlePress} style={styles.footer} color={theme['c-font-label']}>{t(label)}</Text>
          </View>
        )
      : null
  )
}

const styles = createStyle({
  container: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
  footer: {
    textAlign: 'center',
    padding: 10,
  },
})

export default List
