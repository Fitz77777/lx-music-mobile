import { useSyncExternalStore } from 'react'

/**
 * 底部弹层（sheet）是否打开。
 *
 * 原型里 `.phone.sheet-open` 会让 tabbar / mini 一起 `scale(.94)` 并压暗，
 * 关闭时用 500ms 的 cubic-bezier(.32,.72,0,1) 弹回。这里用计数器支持嵌套弹层。
 */
let openCount = 0
const listeners = new Set<() => void>()

const notify = () => { listeners.forEach(listener => { listener() }) }

export const setSheetOpen = (open: boolean) => {
  const next = Math.max(0, openCount + (open ? 1 : -1))
  if (next == openCount) return
  openCount = next
  notify()
}

export const getSheetOpen = () => openCount > 0

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const useSheetOpen = () => useSyncExternalStore(subscribe, getSheetOpen)
