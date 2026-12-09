import { useEffect, useMemo, useState } from 'react'

import { getListMusics } from '@/core/list'

export interface MyListMeta {
  count: number
  pic?: string
}

/**
 * 自建歌单的封面与歌曲数，逻辑与 iPhone「我的」页一致：
 * 优先用列表自身保存的封面，其次取列表内第一首有封面的歌。
 */
export default (lists: LX.List.MyListInfo[]) => {
  const [meta, setMeta] = useState<Record<string, MyListMeta>>({})
  const idsKey = useMemo(() => lists.map(list => list.id).join('|'), [lists])

  useEffect(() => {
    let cancelled = false
    const reload = () => {
      void Promise.all(lists.map(async(list) => {
        const musics = await getListMusics(list.id)
        return [list.id, {
          count: musics.length,
          pic: ('picUrl' in list ? list.picUrl : undefined) ?? musics.find(item => item.meta.picUrl)?.meta.picUrl ?? undefined,
        }] as const
      })).then(entries => {
        if (cancelled) return
        const next: Record<string, MyListMeta> = {}
        entries.forEach(([id, info]) => { next[id] = info })
        setMeta(next)
      })
    }
    reload()
    global.app_event.on('myListMusicUpdate', reload)
    global.state_event.on('mylistUpdated', reload)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', reload)
      global.state_event.off('mylistUpdated', reload)
    }
  // idsKey 已经覆盖列表变更；lists 每次渲染都是新数组，不能直接当依赖
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey])

  return meta
}
