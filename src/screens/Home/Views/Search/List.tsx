import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { InitState as SearchState } from '@/store/search/state'
import type { Source as MusicSource } from '@/store/search/music/state'
import type { Source as SongListSource } from '@/store/search/songlist/state'
import MusicList, { type MusicListType } from './MusicList'
import BlankView, { type BlankViewType } from './BlankView'
import SonglistList from './SonglistList'
import SearchResultList, { type SearchResultListType } from './SearchResultList'

interface ListProps {
  onSearch: (keyword: string) => void
}
export interface ListType {
  loadList: (text: string, source: MusicSource | SongListSource, type: SearchState['searchType']) => void
}

export default forwardRef<ListType, ListProps>(({ onSearch }, ref) => {
  const [listType, setListType] = useState<SearchState['searchType']>('music')
  const [showBlankView, setShowListView] = useState(true)
  // 每种结果各用各的 ref：以前歌曲/歌单共用一个 ref，
  // 切换类型时可能把 loadList 打到即将卸载的那个实例上，歌单就一直停在加载中
  const musicListRef = useRef<MusicListType>(null)
  const songlistListRef = useRef<MusicListType>(null)
  const [request, setRequest] = useState<{
    text: string
    source: MusicSource | SongListSource
    type: SearchState['searchType']
  } | null>(null)
  const blankViewRef = useRef<BlankViewType>(null)
  const artistListRef = useRef<SearchResultListType>(null)
  const albumListRef = useRef<SearchResultListType>(null)

  useImperativeHandle(ref, () => ({
    loadList(text, source, type) {
      if (text) {
        setShowListView(false)
        setListType(type)
        setRequest({ text, source, type })
      } else {
        setRequest(null)
        setShowListView(true)
        requestAnimationFrame(() => {
          blankViewRef.current?.show(source)
        })
      }
    },
  }), [])

  // 等对应的列表组件真正挂载（ref 赋值）后再触发加载；
  // 用 useLayoutEffect 是为了在首帧绘制前就把缓存数据铺上，切 tab 不会闪一下空列表
  useLayoutEffect(() => {
    if (!request) return
    const { text, source, type } = request
    switch (type) {
      case 'artist':
        artistListRef.current?.loadList(text, source as MusicSource)
        break
      case 'album':
        albumListRef.current?.loadList(text, source as MusicSource)
        break
      case 'songlist':
        songlistListRef.current?.loadList(text, source as SongListSource)
        break
      case 'music':
      default:
        musicListRef.current?.loadList(text, source as MusicSource)
        break
    }
  }, [request])

  const renderList = () => {
    switch (listType) {
      case 'songlist':
        return <SonglistList ref={songlistListRef} />
      case 'artist':
        return <SearchResultList ref={artistListRef} searchType="artist" />
      case 'album':
        return <SearchResultList ref={albumListRef} searchType="album" />
      case 'music':
      default:
        return <MusicList ref={musicListRef} />
    }
  }

  return showBlankView ? <BlankView ref={blankViewRef} onSearch={onSearch} /> : renderList()
})
