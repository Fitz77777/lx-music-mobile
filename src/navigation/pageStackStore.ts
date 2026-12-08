import { Animated, Easing } from 'react-native'

import { PAGE_CONFIG, type PageChromeMode, type PageTransitionMode } from './pageConfig'

/**
 * 首页内的推入页栈。
 *
 * 页面不再作为 RNN overlay 窗口打开，而是和底部 Chrome 一起渲染在首页同一个
 * React 树 / 原生窗口里：
 *  - Chrome 只有一个实例，推入时只改变它背后的内容，不会出现两套玻璃或重建窗口；
 *  - 页面仍然是全屏卡片，带自己的转场和右滑/下拉手势；
 *  - 菜单等 RN Modal 从同一个 ViewController 弹出，天然盖在 Chrome 之上。
 */
export interface PageEntry {
  id: string
  name: string
  props?: Record<string, any>
  mode: PageTransitionMode
  chrome: PageChromeMode
  openedAt: number
}

let pages: PageEntry[] = []
let nextId = 0
const listeners = new Set<() => void>()

const emit = () => {
  listeners.forEach(listener => { listener() })
}

export const getPages = () => pages

export const subscribePages = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getTopPage = (): PageEntry | null => pages[pages.length - 1] ?? null

/** 0 = 首页状态（迷你播放器在标签栏上方），1 = 有推入页（Chrome 收起） */
export const pageChromeProgress = new Animated.Value(0)

const CHROME_DURATION = 500
/** 原型 --ease: cubic-bezier(.32,.72,0,1) */
const chromeEase = Easing.bezier(0.32, 0.72, 0, 1)

export const animatePageChrome = (toValue: number, callback?: () => void) => {
  Animated.timing(pageChromeProgress, {
    toValue,
    duration: CHROME_DURATION,
    easing: chromeEase,
    useNativeDriver: true,
  }).start(callback)
}

export const pushPage = (name: string, props?: Record<string, any>) => {
  const config = PAGE_CONFIG[name]
  if (!config) {
    console.warn('pushPage: unknown page', name)
    return null
  }
  const now = Date.now()
  const top = pages[pages.length - 1]
  // 连点/重复触发时不要叠出两个相同的页面
  if (top && top.name == name && now - top.openedAt < 300) return top.id
  const id = `page_${++nextId}`
  pages = [...pages, { id, name, props, ...config, openedAt: now }]
  emit()
  return id
}

export const removePage = (id: string) => {
  const next = pages.filter(page => page.id != id)
  if (next.length == pages.length) return
  pages = next
  emit()
}

export const isStackPage = (id: string) => pages.some(page => page.id == id)

/** 当前页面下面是否还有带 Chrome 的页面（决定关闭时 Chrome 是否回到首页位置） */
export const hasChromePageBelow = (id: string) => {
  const index = pages.findIndex(page => page.id == id)
  if (index <= 0) return false
  return pages.slice(0, index).some(page => page.chrome != 'none')
}

/**
 * 页面“出现”事件：替代 RNN 的 componentDidAppear，供页面里的入场动画/滚动定位使用。
 */
const appearListeners = new Map<string, Set<() => void>>()

export const onPageAppear = (id: string, callback: () => void) => {
  let set = appearListeners.get(id)
  if (!set) {
    set = new Set()
    appearListeners.set(id, set)
  }
  set.add(callback)
  return () => {
    set?.delete(callback)
    if (set && set.size == 0) appearListeners.delete(id)
  }
}

export const emitPageAppear = (id: string) => {
  appearListeners.get(id)?.forEach(callback => { callback() })
}
