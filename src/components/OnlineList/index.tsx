import { useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { View } from 'react-native'
// import LoadingMask, { LoadingMaskType } from '@/components/common/LoadingMask'
import List, { type ListProps, type ListType, type Status, type RowInfoType } from './List'
import ListMenu, { type ListMenuType, type Position, type SelectInfo } from './ListMenu'
import ListMusicMultiAdd, { type MusicMultiAddModalType as ListAddMultiType } from '@/components/MusicMultiAddModal'
import ListMusicAdd, { type MusicAddModalType as ListMusicAddType } from '@/components/MusicAddModal'
import MultipleModeBar, { type MultipleModeBarType } from './MultipleModeBar'
import { clearMusicUrl, handleDislikeMusic, handlePlay, handlePlayLater, handleShare, handleShowMusicSourceDetail } from './listAction'
import { createStyle, toast } from '@/utils/tools'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { LIST_IDS } from '@/config/constant'

export interface OnlineListProps {
  onRefresh: ListProps['onRefresh']
  onLoadMore: ListProps['onLoadMore']
  onPlayList?: ListProps['onPlayList']
  progressViewOffset?: ListProps['progressViewOffset']
  ListHeaderComponent?: ListProps['ListHeaderComponent']
  checkHomePagerIdle?: boolean
  rowType?: RowInfoType
  /** 是否展示歌曲封面（歌单详情等接口无封面的列表传 false，改展示序号） */
  showCover?: boolean
  /** 歌曲行合并进同一个圆角卡片（歌单详情） */
  carded?: boolean
  onScroll?: (offsetY: number) => void
  /** 歌曲菜单「搜索」：传入后显示该菜单项 */
  onSearchMusic?: (musicInfo: LX.Music.MusicInfoOnline) => void
  /** 歌曲菜单「歌曲换源」：传入后显示该菜单项 */
  onToggleSource?: (musicInfo: LX.Music.MusicInfoOnline) => void
  /** 进入 / 退出多选模式（页面顶部的吸顶条要一起让位） */
  onMultiSelectModeChange?: (selecting: boolean) => void
}
export interface OnlineListType {
  setList: (list: LX.Music.MusicInfoOnline[], isAppend?: boolean, showSource?: boolean) => void
  setStatus: (val: Status) => void
}

export default forwardRef<OnlineListType, OnlineListProps>(({
  onRefresh,
  onLoadMore,
  onPlayList,
  progressViewOffset,
  ListHeaderComponent,
  checkHomePagerIdle = false,
  rowType,
  showCover,
  carded,
  onScroll,
  onSearchMusic,
  onToggleSource,
  onMultiSelectModeChange,
}, ref) => {
  const listRef = useRef<ListType>(null)
  const multipleModeBarRef = useRef<MultipleModeBarType>(null)
  const listMusicAddRef = useRef<ListMusicAddType>(null)
  const listMusicMultiAddRef = useRef<ListAddMultiType>(null)
  const listMenuRef = useRef<ListMenuType>(null)
  const [selectedCount, setSelectedCount] = useState(0)
  const [menuIndex, setMenuIndex] = useState(-1)
  // const loadingMaskRef = useRef<LoadingMaskType>(null)

  useImperativeHandle(ref, () => ({
    setList(list, isAppend = false, showSource = false) {
      listRef.current?.setList(list, isAppend, showSource)
      multipleModeBarRef.current?.setIsSelectAll(false)
    },
    setStatus(val) {
      listRef.current?.setStatus(val)
    },
  }))

  const hancelMultiSelect = () => {
    multipleModeBarRef.current?.show()
    listRef.current?.setIsMultiSelectMode(true)
    onMultiSelectModeChange?.(true)
  }
  const hancelExitSelect = () => {
    multipleModeBarRef.current?.exitSelectMode()
    listRef.current?.setIsMultiSelectMode(false)
    onMultiSelectModeChange?.(false)
  }

  const getSelectedList = () => listRef.current?.getSelectedList() ?? []

  const handlePlaySelected = () => {
    const selected = getSelectedList()
    if (!selected.length) return
    void setTempList(`selected__${Date.now()}`, [...selected])
      .then(async() => { await playList(LIST_IDS.TEMP, 0) })
      .catch((err: unknown) => { toast(err instanceof Error ? err.message : String(err)) })
    hancelExitSelect()
  }
  const handlePlayLaterSelected = () => {
    const selected = getSelectedList()
    if (!selected.length) return
    handlePlayLater(selected[0], selected, hancelExitSelect)
  }
  const handleAddSelected = () => {
    const selected = getSelectedList()
    if (!selected.length) return
    listMusicMultiAddRef.current?.show({ selectedList: selected, listId: '', isMove: false })
  }

  const showMenu = (musicInfo: LX.Music.MusicInfoOnline, index: number, position: Position) => {
    setMenuIndex(index)
    listMenuRef.current?.show({
      musicInfo,
      index,
      single: false,
      selectedList: listRef.current!.getSelectedList(),
    }, position)
  }
  const handleAddMusic = (info: SelectInfo) => {
    if (info.selectedList.length) {
      listMusicMultiAddRef.current?.show({ selectedList: info.selectedList, listId: '', isMove: false })
    } else {
      listMusicAddRef.current?.show({ musicInfo: info.musicInfo, listId: '', isMove: false })
    }
  }

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <List
          ref={listRef}
          onShowMenu={showMenu}
          onMuiltSelectMode={hancelMultiSelect}
          onSelectAll={isAll => multipleModeBarRef.current?.setIsSelectAll(isAll)}
          onSelectChange={setSelectedCount}
          onRefresh={onRefresh}
          onLoadMore={onLoadMore}
          onPlayList={onPlayList}
          progressViewOffset={progressViewOffset}
          ListHeaderComponent={ListHeaderComponent}
          showCover={showCover}
          carded={carded}
          onScroll={onScroll}
          menuIndex={menuIndex}
          checkHomePagerIdle={checkHomePagerIdle}
          rowType={rowType}
        />
        <MultipleModeBar
          ref={multipleModeBarRef}
          selectedCount={selectedCount}
          onPlaySelected={handlePlaySelected}
          onPlayLaterSelected={handlePlayLaterSelected}
          onAddSelected={handleAddSelected}
          onSelectAll={isAll => listRef.current?.selectAll(isAll)}
          onExitSelectMode={hancelExitSelect}
        />
      </View>
      <ListMusicAdd ref={listMusicAddRef} onAdded={() => { hancelExitSelect() }} />
      <ListMusicMultiAdd ref={listMusicMultiAddRef} onAdded={() => { hancelExitSelect() }} />
      <ListMenu
        ref={listMenuRef}
        onPlay={info => { handlePlay(info.musicInfo) }}
        onPlayLater={info => { hancelExitSelect(); handlePlayLater(info.musicInfo, info.selectedList, hancelExitSelect) }}
        onCopyName={info => { handleShare(info.musicInfo) }}
        onSearch={onSearchMusic ? info => { onSearchMusic(info.musicInfo) } : undefined}
        onToggleSource={onToggleSource ? info => { onToggleSource(info.musicInfo) } : undefined}
        onAdd={handleAddMusic}
        onMusicSourceDetail={info => { void handleShowMusicSourceDetail(info.musicInfo) }}
        onRemoveCache={info => { void clearMusicUrl(info.musicInfo) }}
        onDislikeMusic={info => { void handleDislikeMusic(info.musicInfo) }}
        onHide={() => { setMenuIndex(-1) }}
      />
      {/* <LoadingMask ref={loadingMaskRef} /> */}
    </View>
  )
})


const styles = createStyle({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  list: {
    flex: 1,
  },
  exitMultipleModeBtn: {
    height: 40,
  },
})

