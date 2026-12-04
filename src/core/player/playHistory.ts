import { getPlayHistory as getPlayHistoryFromStore, savePlayHistory } from '@/utils/data'

/** 最近播放最多保留的歌曲数量 */
const MAX_PLAY_HISTORY = 30

type PlayHistory = LX.Player.PlayMusicInfo[]
type Listener = (list: PlayHistory) => void

let historyList: PlayHistory = []
let initPromise: Promise<void> | null = null
const listeners = new Set<Listener>()

const ensureInit = async() => {
  initPromise ??= getPlayHistoryFromStore().then(list => {
    historyList = list
  })
  return initPromise
}

const emit = () => {
  const list = [...historyList]
  listeners.forEach(listener => { listener(list) })
}

/** 订阅最近播放列表变化，返回取消订阅函数 */
export const subscribePlayHistory = (listener: Listener) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** 读取持久化的最近播放列表 */
export const getPlayHistoryList = async() => {
  await ensureInit()
  return [...historyList]
}

/** 记录一首刚开始播放的歌曲（重复歌曲会移到最前面） */
export const addPlayHistory = async(info: LX.Player.PlayMusicInfo) => {
  const { musicInfo, listId, isTempPlay } = info
  if (!musicInfo) return
  await ensureInit()
  // 同一首歌只保留最新一条，避免切歌/重复播放时列表里出现重复项
  historyList = [
    { musicInfo, listId, isTempPlay },
    ...historyList.filter(item => item.musicInfo.id != musicInfo.id),
  ].slice(0, MAX_PLAY_HISTORY)
  emit()
  void savePlayHistory(historyList)
}

export const clearPlayHistory = async() => {
  await ensureInit()
  historyList = []
  emit()
  void savePlayHistory(historyList)
}
