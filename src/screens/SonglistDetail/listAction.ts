import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import { LIST_IDS } from '@/config/constant'
import listState from '@/store/list/state'
import { toMD5 } from '@/utils/tools'
import { cancelCollectedList, createCollectedList, findCollectedList } from '@/utils/collect'
import { type Source } from '@/store/songlist/state'

const getListId = (id: string, source: LX.OnlineSource) => `${source}__${id}`

export const handlePlay = async(id: string, source: Source, list?: LX.Music.MusicInfoOnline[], index = 0) => {
  const listId = getListId(id, source)
  let isPlayingList = false
  // console.log(list)
  if (!list?.length) list = (await getListDetail(id, source, 1)).list
  if (list?.length) {
    await setTempList(listId, [...list])
    void playList(LIST_IDS.TEMP, index)
    isPlayingList = true
  }
  const fullList = await getListDetailAll(source, id)
  if (!fullList.length) return
  if (isPlayingList) {
    if (listState.tempListMeta.id == listId) {
      await setTempList(listId, [...fullList])
    }
  } else {
    await setTempList(listId, [...fullList])
    void playList(LIST_IDS.TEMP, index)
  }
}

export const handleCollect = async(id: string, source: Source, name: string) => {
  const listId = getListId(id, source)

  // 兼容历史数据的两种 sourceListId 写法
  const targetList = findCollectedList([listId, id])
  if (targetList) {
    // 已收藏：再点一次是取消收藏，而不是更新歌单内容
    await cancelCollectedList(targetList)
    return
  }

  await createCollectedList({
    name,
    id: `${source}_${toMD5(listId)}`,
    source,
    sourceListId: id,
    loadList: async() => getListDetailAll(source, id),
  })
}
