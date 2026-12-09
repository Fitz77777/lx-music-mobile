import { useEffect, useState } from 'react'
import state, { type InitState } from './state'
import { getListMusics } from '@/core/list'

export const useMyList = () => {
  const [lists, setList] = useState(state.allList)
  lists[0].name = global.i18n.t('list_name_default')
  lists[1].name = global.i18n.t('list_name_love')

  useEffect(() => {
    const handleConfigUpdate = (keys: Array<keyof LX.AppSetting>) => {
      if (!keys.includes('common.langId')) return
      setList((lists) => {
        lists[0].name = global.i18n.t('list_name_default')
        lists[1].name = global.i18n.t('list_name_love')
        return [...lists]
      })
    }
    global.state_event.on('mylistUpdated', setList)
    global.state_event.on('configUpdated', handleConfigUpdate)
    return () => {
      global.state_event.off('mylistUpdated', setList)
      global.state_event.off('configUpdated', handleConfigUpdate)
    }
  }, [])

  return lists
}

export const useActiveListId = () => {
  const [id, setId] = useState(state.activeListId)

  useEffect(() => {
    global.state_event.on('mylistToggled', setId)
    return () => {
      global.state_event.off('mylistToggled', setId)
    }
  }, [])

  return id
}


export const useMusicList = () => {
  const [list, setList] = useState<LX.List.ListMusics>([])

  useEffect(() => {
    const handleToggle = (activeListId: string) => {
      void getListMusics(activeListId).then((list) => {
        setList([...list])
      })
    }
    const handleChange = (ids: string[]) => {
      if (!ids.includes(state.activeListId)) return
      void getListMusics(state.activeListId).then((list) => {
        setList([...list])
      })
    }
    global.state_event.on('mylistToggled', handleToggle)
    global.app_event.on('myListMusicUpdate', handleChange)

    handleToggle(state.activeListId)

    return () => {
      global.state_event.off('mylistToggled', handleToggle)
      global.app_event.off('myListMusicUpdate', handleChange)
    }
  }, [])

  return list
}

export const useListMusics = (listId: string) => {
  const [list, setList] = useState<LX.List.ListMusics>([])

  useEffect(() => {
    let cancelled = false
    const load = () => {
      void getListMusics(listId).then(musics => {
        // 列表 id 切换或组件卸载后，旧请求的结果不能再覆盖新状态
        if (cancelled) return
        setList([...musics])
      }).catch(err => {
        if (cancelled) return
        console.log(err)
      })
    }
    const handleChange = (ids: string[]) => {
      if (!ids.includes(listId)) return
      load()
    }
    load()
    global.app_event.on('myListMusicUpdate', handleChange)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', handleChange)
    }
  }, [listId])

  return list
}

/**
 * 批量读取多个歌单的歌曲数（侧边栏/卡片展示用），列表内容变化时自动刷新。
 */
export const useListMusicCounts = (ids: string[]) => {
  const [counts, setCounts] = useState<Record<string, number>>({})
  // ids 是数组，用字符串做依赖，避免每次渲染都重新订阅
  const key = ids.join('|')

  useEffect(() => {
    let cancelled = false
    const load = () => {
      void Promise.all(ids.map(async(id) => {
        const musics = await getListMusics(id)
        return [id, musics.length] as const
      })).then(list => {
        if (cancelled) return
        const next: Record<string, number> = {}
        for (const [id, count] of list) next[id] = count
        setCounts(next)
      })
    }
    load()
    global.app_event.on('myListMusicUpdate', load)
    global.state_event.on('mylistUpdated', load)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', load)
      global.state_event.off('mylistUpdated', load)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return counts
}

export const useMusicExistsList = (list: LX.List.MyListInfo, musicInfo: LX.Music.MusicInfo) => {
  const [isExists, setExists] = useState(false)

  useEffect(() => {
    void getListMusics(list.id).then((musics) => {
      setExists(musics.some(s => s.id == musicInfo.id))
    })
  }, [list.id, musicInfo.id])

  return isExists
}

export const useListFetching = (listId: string) => {
  const [fetching, setFetching] = useState(!!state.fetchingListStatus[listId])

  useEffect(() => {
    let prevStatus = state.fetchingListStatus[listId]
    const handleUpdate = (status: InitState['fetchingListStatus']) => {
      let currentStatus = status[listId]
      if (currentStatus == null || prevStatus == status[listId]) return
      setFetching(prevStatus = currentStatus)
    }
    global.state_event.on('fetchingListStatusUpdated', handleUpdate)
    return () => {
      global.state_event.off('fetchingListStatusUpdated', handleUpdate)
    }
  }, [listId])

  return fetching
}

