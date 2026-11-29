import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { getListDetail, getListDetailAll } from '@/core/leaderboard'
import { LIST_IDS } from '@/config/constant'
import listState from '@/store/list/state'
import { toMD5 } from '@/utils/tools'
import { cancelCollectedList, createCollectedList, findCollectedList } from '@/utils/collect'


const getListId = (id: string) => `board__${id}`

export const handlePlay = async(id: string, list?: LX.Music.MusicInfoOnline[], index = 0) => {
  let isPlayingList = false
  // console.log(list)
  const listId = getListId(id)
  if (!list?.length) list = (await getListDetail(id, 1)).list
  if (list?.length) {
    await setTempList(listId, [...list])
    void playList(LIST_IDS.TEMP, index)
    isPlayingList = true
  }
  const fullList = await getListDetailAll(id)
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

export const handleCollect = async(id: string, name: string, source: LX.OnlineSource) => {
  const listId = getListId(id)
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
    sourceListId: listId,
    loadList: async() => getListDetailAll(id),
  })
}
