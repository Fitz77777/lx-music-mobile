import { createList, removeUserList } from '@/core/list'
import listState from '@/store/list/state'
import { confirmDialog, toast } from '@/utils/tools'

/**
 * 查找某个在线歌单 / 排行榜是否已收藏到「我的列表」。
 *
 * 历史数据里 `sourceListId` 有「原始 id」和「source__id」两种写法，
 * 所以调用方把所有可能的 key 都传进来。
 */
export const findCollectedList = (keys: Array<string | undefined>) => {
  const keyList = keys.filter((item): item is string => !!item)
  if (!keyList.length) return undefined
  return listState.userList.find(list => !!list.sourceListId && keyList.includes(list.sourceListId))
}

/**
 * 已收藏的在线歌单 / 排行榜再次点击时取消收藏：
 * 确认后把它从「我的列表」移除（不是更新歌单内容）。
 */
export const cancelCollectedList = async(target: LX.List.UserListInfo) => {
  const confirm = await confirmDialog({
    message: global.i18n.t('collect_cancel_tip', { name: target.name }),
    cancelButtonText: global.i18n.t('dialog_cancel'),
    confirmButtonText: global.i18n.t('collect_cancel_confirm'),
  })
  if (!confirm) return false
  await removeUserList([target.id])
  toast(global.i18n.t('collect_cancel_success'))
  return true
}

export interface CollectedListOptions {
  name: string
  /** 本地列表 id */
  id: string
  source: LX.OnlineSource
  /** 在线歌单 / 排行榜标记，用于判断是否已收藏 */
  sourceListId: string
  picUrl?: string
  /** 拉取要收藏的完整歌曲列表 */
  loadList: () => Promise<LX.Music.MusicInfoOnline[]>
}

/**
 * 收藏在线歌单 / 排行榜：拉全量歌曲后创建本地列表。
 * 网络失败等异常统一 toast 提示，避免调用方 `void handleCollect()` 产生未处理异常。
 */
export const createCollectedList = async({
  name,
  id,
  source,
  sourceListId,
  picUrl,
  loadList,
}: CollectedListOptions) => {
  try {
    const list = await loadList()
    await createList({
      name,
      id,
      list,
      source,
      sourceListId,
      // 调用方没给封面时，用第一首歌的封面兜底
      picUrl: picUrl ?? list[0]?.meta.picUrl ?? undefined,
    })
    toast(global.i18n.t('collect_success'))
    return true
  } catch (err) {
    toast(err instanceof Error ? err.message : String(err))
    return false
  }
}
