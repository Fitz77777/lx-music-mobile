import { Animated, Easing } from 'react-native'

/**
 * 搜索浮层打开时底部 Chrome（迷你播放器 + 标签栏）的下沉进度。
 *
 * 0 = 首页位置，1 = 收起（和推入页一样）。
 * 它和 pageChromeProgress 相加后一起驱动 FloatingChrome：
 * 搜索页是标签页而不是推入页，单独用一个值可以在推入页返回时也保持收起。
 */
export const searchChromeProgress = new Animated.Value(0)

/** 与推入页 Chrome 收起/展开完全一致：500ms cubic-bezier(.32,.72,0,1) */
const CHROME_DURATION = 500
const chromeEase = Easing.bezier(0.32, 0.72, 0, 1)

export const animateSearchChrome = (open: boolean, duration = CHROME_DURATION) => {
  Animated.timing(searchChromeProgress, {
    toValue: open ? 1 : 0,
    duration,
    easing: chromeEase,
    useNativeDriver: true,
  }).start()
}
