import { Animated, Easing } from 'react-native'

import { setNavActiveId } from '@/core/common'
import commonState from '@/store/common/state'

/**
 * 设置页退场进度：0 = 设置页完全展开，1 = 已整体滑出、回到「我的」。
 *
 * 设置是首页的标签页而不是推入页，没有自己的转场，所以用一个共享值同时驱动
 *  - 设置页（连同大标题栏）的整体横向位移
 *  - 底部 Chrome（迷你播放器 + 标签栏）的上升
 *  - 下层「我的」页的显影
 * 三者同步后，观感和从歌单页右滑返回一致。
 *
 * 这里必须用 JS 驱动（useNativeDriver: false）：原生驱动不会回调监听器，
 * 另两个联动就收不到进度。
 */
export const settingsSwipeProgress = new Animated.Value(0)

/** 与推入页收起（pageChromeProgress）一致：500ms + cubic-bezier(.32,.72,0,1) */
const DURATION = 500
const ease = Easing.bezier(0.32, 0.72, 0, 1)
/** 标签页淡出 280ms，复位要等它结束，否则设置页会闪回视野 */
const RESET_DELAY = 320

let closing = false
let resetTimer: ReturnType<typeof setTimeout> | null = null

const clearResetTimer = () => {
  if (resetTimer == null) return
  clearTimeout(resetTimer)
  resetTimer = null
}

export const isSettingsClosing = () => closing

/** 完成 / 系统返回 / 右滑到位：滑出设置页后再切回「我的」 */
export const closeSettings = () => {
  if (closing) return
  closing = true
  clearResetTimer()
  Animated.timing(settingsSwipeProgress, {
    toValue: 1,
    duration: DURATION,
    easing: ease,
    useNativeDriver: false,
  }).start(({ finished }) => {
    if (!finished) {
      closing = false
      return
    }
    // 平板侧栏在动画期间可能已经切到别的标签，只在仍停留在设置时回到「我的」
    if (commonState.navActiveId == 'nav_setting') setNavActiveId('nav_love')
    clearResetTimer()
    resetTimer = setTimeout(() => {
      resetTimer = null
      settingsSwipeProgress.setValue(0)
      closing = false
    }, RESET_DELAY)
  })
}

/** 回到设置页时归零（重新进入设置 / 切换主题等导致的重挂载） */
export const resetSettingsSwipe = () => {
  clearResetTimer()
  closing = false
  settingsSwipeProgress.stopAnimation()
  settingsSwipeProgress.setValue(0)
}

/** 松手未达到阈值：弹回原位 */
export const cancelSettingsSwipe = () => {
  clearResetTimer()
  Animated.spring(settingsSwipeProgress, {
    toValue: 0,
    damping: 22,
    stiffness: 260,
    mass: 0.9,
    useNativeDriver: false,
  }).start()
}
