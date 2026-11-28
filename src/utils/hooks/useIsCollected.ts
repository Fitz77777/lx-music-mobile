import { useEffect, useState } from 'react'

import listState from '@/store/list/state'

const match = (keys: string[]) => {
  if (!keys.length) return false
  return listState.userList.some(list => {
    const stored = list.sourceListId
    return !!stored && keys.includes(stored)
  })
}

/**
 * 判断某个在线歌单 / 排行榜是否已经收藏到「我的列表」。
 *
 * 历史数据里 `sourceListId` 有「原始 id」和「source__id」两种写法，
 * 所以调用方把所有可能的 key 都传进来（如 [id, `${source}__${id}`]）。
 */
export default (keys: Array<string | undefined>) => {
  const key = keys.filter((item): item is string => !!item).join('|')
  const [collected, setCollected] = useState(() => match(key ? key.split('|') : []))

  useEffect(() => {
    const update = () => { setCollected(match(key ? key.split('|') : [])) }
    update()
    global.state_event.on('mylistUpdated', update)
    return () => {
      global.state_event.off('mylistUpdated', update)
    }
  }, [key])

  return collected
}
