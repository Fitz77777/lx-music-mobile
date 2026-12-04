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
