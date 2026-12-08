import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import OnlineList, { type OnlineListType, type OnlineListProps } from '@/components/OnlineList'
import { search } from '@/core/search/music'
import searchMusicState, { type Source } from '@/store/search/music/state'

// export type MusicListProps = Pick<OnlineListProps,
// 'onLoadMore'
// | 'onPlayList'
// | 'onRefresh'
// >

export interface MusicListType {
  loadList: (text: string, source: Source) => void
}

export default forwardRef<MusicListType, {}>((props, ref) => {
  const listRef = useRef<OnlineListType>(null)
  const searchInfoRef = useRef<{ text: string, source: Source }>({ text: '', source: 'kw' })
  const isUnmountedRef = useRef(false)
  useImperativeHandle(ref, () => ({
    async loadList(text, source) {
      // 下拉刷新 / 加载更多依赖这里记录的关键词与音源，缓存命中也要更新
      searchInfoRef.current.text = text
      searchInfoRef.current.source = source
      const cached = searchMusicState.listInfos[source]?.list ?? []
      // 命中缓存时直接铺数据，不要先清空再回填，否则切 tab 会闪一下（抽搐感）
      if (searchMusicState.searchText == text && searchMusicState.source == source && cached.length) {
        listRef.current?.setList(cached, false)
        return
      }
      listRef.current?.setList([], false)
      listRef.current?.setStatus('loading')
      const page = 1
      return search(text, page, source).then((list) => {
        if (isUnmountedRef.current) return
        listRef.current?.setList(list, false)
        listRef.current?.setStatus((searchMusicState.listInfos[source]?.maxPage ?? 0) <= page ? 'end' : 'idle')
      }).catch(() => {
        listRef.current?.setStatus('error')
      })
    },
  }), [])

  useEffect(() => {
    isUnmountedRef.current = false
    return () => {
      isUnmountedRef.current = true
    }
  }, [])


  const handleRefresh: OnlineListProps['onRefresh'] = () => {
    const page = 1
    listRef.current?.setStatus('refreshing')
    search(searchInfoRef.current.text, page, searchInfoRef.current.source).then((list) => {
      // const result = setListInfo(listDetail, searchMusicState.listDetailInfo.id, page)
      if (isUnmountedRef.current) return
      listRef.current?.setList(list, false)
      listRef.current?.setStatus((searchMusicState.listInfos[searchInfoRef.current.source]?.maxPage ?? 0) <= page ? 'end' : 'idle')
    }).catch(() => {
      listRef.current?.setStatus('error')
    })
  }
  const handleLoadMore: OnlineListProps['onLoadMore'] = () => {
    listRef.current?.setStatus('loading')
    const info = searchMusicState.listInfos[searchInfoRef.current.source]
    const page = info?.list.length ? info.page + 1 : 1
    search(searchInfoRef.current.text, page, searchInfoRef.current.source).then((list) => {
      // const result = setListInfo(listDetail, searchMusicState.listDetailInfo.id, page)
      if (isUnmountedRef.current) return
      listRef.current?.setList(list, true)
      listRef.current?.setStatus((info?.maxPage ?? 0) <= page ? 'end' : 'idle')
    }).catch(() => {
      listRef.current?.setStatus('error')
    })
  }

  return <OnlineList
    ref={listRef}
    onRefresh={handleRefresh}
    onLoadMore={handleLoadMore}
    checkHomePagerIdle
  />
})

