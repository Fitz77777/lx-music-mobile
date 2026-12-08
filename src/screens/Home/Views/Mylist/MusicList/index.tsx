import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import listState from '@/store/list/state'
import ListMenu, { type ListMenuType, type Position, type SelectInfo } from './ListMenu'
import { clearMusicUrl, handleDislikeMusic, handlePlay, handlePlayLater, handleRemove, handleShare, handleShowMusicSourceDetail, handleUpdateMusicInfo, handleUpdateMusicPosition } from './listAction'
import List, { type ListType } from './List'
import ListMusicAdd, { type MusicAddModalType as ListMusicAddType } from '@/components/MusicAddModal'
import ListMusicMultiAdd, { type MusicMultiAddModalType as ListAddMultiType } from '@/components/MusicMultiAddModal'
import { createStyle } from '@/utils/tools'
import { type LayoutChangeEvent, View } from 'react-native'
import ActiveList, { type ActiveListType } from './ActiveList'
import MultipleModeBar, { type MultipleModeBarType } from '@/components/OnlineList/MultipleModeBar'
import ListSearchBar, { type ListSearchBarType } from './ListSearchBar'
import ListMusicSearch, { type ListMusicSearchType } from './ListMusicSearch'
import MusicPositionModal, { type MusicPositionModalType } from './MusicPositionModal'
import MetadataEditModal, { type MetadataEditType, type MetadataEditProps } from '@/components/MetadataEditModal'
import MusicToggleModal, { type MusicToggleModalType } from './MusicToggleModal'
import { playListById } from '@/core/player/player'


export default ({ showActiveList = true, showCover = true, listId, startAtTop = false, header, onScroll, onMultiSelectModeChange }: {
  showActiveList?: boolean
  showCover?: boolean
  listId?: string
  startAtTop?: boolean
  header?: ReactNode
  onScroll?: (offsetY: number) => void
  /** 进入 / 退出多选（页面顶部的悬停表头要让位） */
  onMultiSelectModeChange?: (selecting: boolean) => void
} = {}) => {
  // const t = useI18n()
  const activeListRef = useRef<ActiveListType>(null)
  const listMusicSearchRef = useRef<ListMusicSearchType>(null)
  const listRef = useRef<ListType>(null)
  const multipleModeBarRef = useRef<MultipleModeBarType>(null)
  const listSearchBarRef = useRef<ListSearchBarType>(null)
  const listMusicAddRef = useRef<ListMusicAddType>(null)
  const listMusicMultiAddRef = useRef<ListAddMultiType>(null)
  const musicPositionModalRef = useRef<MusicPositionModalType>(null)
  const metadataEditTypeRef = useRef<MetadataEditType>(null)
  const listMenuRef = useRef<ListMenuType>(null)
  const musicToggleModalRef = useRef<MusicToggleModalType>(null)
  const layoutHeightRef = useRef<number>(0)
  const isShowMultipleModeBar = useRef(false)
  const isShowSearchBarModeBar = useRef(false)
  const selectedInfoRef = useRef<SelectInfo>()
  const [selectedCount, setSelectedCount] = useState(0)
  // 多选时顶部工具条占用的高度，列表据此在顶部留白
  const [multiTopInset, setMultiTopInset] = useState(0)
  // console.log('render index list')

  const hancelMultiSelect = useCallback(() => {
    if (!isShowSearchBarModeBar.current) activeListRef.current?.setVisibleBar(false)
    isShowMultipleModeBar.current = true
    multipleModeBarRef.current?.show()
    listRef.current?.setIsMultiSelectMode(true)
    onMultiSelectModeChange?.(true)
  }, [onMultiSelectModeChange])
  const hancelExitSelect = useCallback(() => {
    if (!isShowSearchBarModeBar.current) activeListRef.current?.setVisibleBar(true)
    multipleModeBarRef.current?.exitSelectMode()
    listRef.current?.setIsMultiSelectMode(false)
    isShowMultipleModeBar.current = false
    onMultiSelectModeChange?.(false)
  }, [onMultiSelectModeChange])
  const getSelectedList = useCallback(() => listRef.current?.getSelectedList() ?? [], [])
  const handlePlaySelected = useCallback(() => {
    const selected = getSelectedList()
    if (!selected.length) return
    // 从选中项的第一首开始播放当前歌单
    void playListById(listState.activeListId, selected[0].id)
    hancelExitSelect()
  }, [getSelectedList, hancelExitSelect])
  const handlePlayLaterSelected = useCallback(() => {
    const selected = getSelectedList()
    if (!selected.length) return
    handlePlayLater(listState.activeListId, selected[0], selected, hancelExitSelect)
  }, [getSelectedList, hancelExitSelect])
  const handleAddSelected = useCallback(() => {
    const selected = getSelectedList()
    if (!selected.length) return
    listMusicMultiAddRef.current?.show({ selectedList: selected, listId: listState.activeListId, isMove: false })
  }, [getSelectedList])
  const handleRemoveSelected = useCallback(() => {
    const selected = getSelectedList()
    if (!selected.length) return
    handleRemove(listState.activeListId, selected[0], selected, hancelExitSelect)
  }, [getSelectedList, hancelExitSelect])
  const hancelScrollToTop = useCallback(() => {
    listRef.current?.scrollToTop()
  }, [])

  const showMenu = useCallback((musicInfo: LX.Music.MusicInfo, index: number, position: Position) => {
    listMenuRef.current?.show({
      musicInfo,
      index,
      listId: listState.activeListId,
      single: false,
      selectedList: listRef.current!.getSelectedList(),
    }, position)
  }, [])
  const handleShowSearch = useCallback(() => {
    isShowSearchBarModeBar.current = true
    // 新多选栏没有「隐藏」态，搜索时直接退出多选，避免两条玻璃条叠在一起
    if (isShowMultipleModeBar.current) hancelExitSelect()
    else activeListRef.current?.setVisibleBar(false)
    listSearchBarRef.current?.show()
  }, [hancelExitSelect])
  const handleExitSearch = useCallback(() => {
    isShowSearchBarModeBar.current = false
    listMusicSearchRef.current?.hide()
    listSearchBarRef.current?.hide()
    if (!isShowMultipleModeBar.current) activeListRef.current?.setVisibleBar(true)
  }, [])
  const handleScrollToInfo = useCallback((info: LX.Music.MusicInfo) => {
    listRef.current?.scrollToInfo(info)
    handleExitSearch()
  }, [handleExitSearch])
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    layoutHeightRef.current = e.nativeEvent.layout.height
  }, [])

  useEffect(() => {
    const showSearch = () => { handleShowSearch() }
    global.app_event.on('showMylistSearchBar', showSearch)
    return () => {
      global.app_event.off('showMylistSearchBar', showSearch)
    }
  }, [handleShowSearch])

  const handleAddMusic = useCallback((info: SelectInfo) => {
    if (info.selectedList.length) {
      listMusicMultiAddRef.current?.show({ selectedList: info.selectedList, listId: info.listId, isMove: false })
    } else {
      listMusicAddRef.current?.show({ musicInfo: info.musicInfo, listId: info.listId, isMove: false })
    }
  }, [])
  const handleMoveMusic = useCallback((info: SelectInfo) => {
    if (info.selectedList.length) {
      listMusicMultiAddRef.current?.show({ selectedList: info.selectedList, listId: info.listId, isMove: true })
    } else {
      listMusicAddRef.current?.show({ musicInfo: info.musicInfo, listId: info.listId, isMove: true })
    }
  }, [])
  const handleEditMetadata = useCallback((info: SelectInfo) => {
    if (info.musicInfo.source != 'local') return
    selectedInfoRef.current = info
    metadataEditTypeRef.current?.show(info.musicInfo.meta.filePath)
  }, [])
  const handleUpdateMetadata = useCallback<MetadataEditProps['onUpdate']>((info) => {
    if (!selectedInfoRef.current || selectedInfoRef.current.musicInfo.source != 'local') return
    handleUpdateMusicInfo(selectedInfoRef.current.listId, selectedInfoRef.current.musicInfo, info)
  }, [])


  return (
    <View style={styles.container}>
      <View style={{ zIndex: 2 }}>
        {showActiveList ? <ActiveList ref={activeListRef} onShowSearchBar={handleShowSearch} onScrollToTop={hancelScrollToTop} /> : null}
        <ListSearchBar
          ref={listSearchBarRef}
          onSearch={keyword => listMusicSearchRef.current?.search(keyword, layoutHeightRef.current)}
          onExitSearch={handleExitSearch}
        />
      </View>
      <View style={{ flex: 1 }} onLayout={onLayout}>
        <List
          ref={listRef}
          onShowMenu={showMenu}
          onMuiltSelectMode={hancelMultiSelect}
          onSelectAll={isAll => multipleModeBarRef.current?.setIsSelectAll(isAll)}
          onSelectChange={setSelectedCount}
          multiSelectTopInset={multiTopInset}
          onToggleSource={info => musicToggleModalRef.current?.show({ musicInfo: info, listId: listState.activeListId })}
          showCover={showCover}
          listId={listId}
          startAtTop={startAtTop}
          ListHeaderComponent={header}
          onScroll={onScroll}
        />
        <ListMusicSearch
          ref={listMusicSearchRef}
          onScrollToInfo={handleScrollToInfo}
        />
        <MultipleModeBar
          ref={multipleModeBarRef}
          selectedCount={selectedCount}
          onTopInsetChange={setMultiTopInset}
          onPlaySelected={handlePlaySelected}
          onPlayLaterSelected={handlePlayLaterSelected}
          onAddSelected={handleAddSelected}
          onRemoveSelected={handleRemoveSelected}
          onSelectAll={isAll => listRef.current?.selectAll(isAll)}
          onExitSelectMode={hancelExitSelect}
        />
      </View>
      <ListMusicAdd ref={listMusicAddRef} onAdded={hancelExitSelect} />
      <ListMusicMultiAdd ref={listMusicMultiAddRef} onAdded={hancelExitSelect} />
      <MusicPositionModal ref={musicPositionModalRef}
        onUpdatePosition={(info, postion) => { handleUpdateMusicPosition(postion, info.listId, info.musicInfo, info.selectedList, hancelExitSelect) }} />
      <ListMenu
        ref={listMenuRef}
        onPlay={info => { handlePlay(info.listId, info.index) }}
        onPlayLater={info => { hancelExitSelect(); handlePlayLater(info.listId, info.musicInfo, info.selectedList, hancelExitSelect) }}
        onRemove={info => { hancelExitSelect(); handleRemove(info.listId, info.musicInfo, info.selectedList, hancelExitSelect) }}
        onDislikeMusic={info => { void handleDislikeMusic(info.musicInfo) }}
        onCopyName={info => { handleShare(info.musicInfo) }}
        onMusicSourceDetail={info => { void handleShowMusicSourceDetail(info.musicInfo) }}
        onAdd={handleAddMusic}
        onMove={handleMoveMusic}
        onEditMetadata={handleEditMetadata}
        onChangePosition={info => musicPositionModalRef.current?.show(info)}
        onToggleSource={info => musicToggleModalRef.current?.show(info)}
        onRemoveCache={info => { void clearMusicUrl(info.musicInfo) }}
      />
      <MetadataEditModal
        ref={metadataEditTypeRef}
        onUpdate={handleUpdateMetadata}
      />
      <MusicToggleModal ref={musicToggleModalRef} />
    </View>
  )
}


const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
})
