/**
 * 底部悬浮 Chrome（MiniPlayer + Tabbar）的显隐开关。
 *
 * 进入列表多选模式时，底部的批量操作条要占用同一块位置（原型里
 * `.batch` 就是顶替 `#mini` 出现的），所以这里用一个极小的订阅式开关
 * 让 `FloatingChrome` 淡出下沉，退出多选后自动恢复。
 *
 * 不用 Redux：只有一处读写，且需要在任意页面（含推入页）都能生效。
 */
let hidden = false
const listeners = new Set<() => void>()

export const setFloatingChromeHidden = (value: boolean) => {
  if (hidden == value) return
  hidden = value
  listeners.forEach(listener => { listener() })
}

export const getFloatingChromeHidden = () => hidden

export const subscribeFloatingChromeHidden = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * 首页 Chrome 是否被推入页自带的 Chrome 盖住。
 *
 * 每个推入页（歌单/歌手/专辑等）都会在页面窗口里渲染自己的迷你播放器与标签栏，
 * 它位于首页 Chrome 之上。两套玻璃同时可见时会互相叠加、重复采样背景，
 * 看起来就是一次「重绘」。所以只要有一个推入页 Chrome 已经完成布局，
 * 就把首页 Chrome 整个卸载；等推入页 Chrome 回到首页位置后再恢复，
 * 交接时两者位置/状态完全一致，视觉上没有跳变。
 */
const coveringPages = new Set<string>()
const coverListeners = new Set<() => void>()

const emitCover = () => {
  coverListeners.forEach(listener => { listener() })
}

export const addHomeChromeCover = (id: string) => {
  if (coveringPages.has(id)) return
  coveringPages.add(id)
  emitCover()
}

export const removeHomeChromeCover = (id: string) => {
  if (!coveringPages.delete(id)) return
  emitCover()
}

export const getHomeChromeCovered = () => coveringPages.size > 0

export const subscribeHomeChromeCovered = (listener: () => void) => {
  coverListeners.add(listener)
  return () => {
    coverListeners.delete(listener)
  }
}
