import { useIsPad } from '@/utils/hooks'
import { useBottomOverlayInset } from '@/components/common/BottomOverlayInset'
import { iosHomeBottomInset, iosPadBottomInset } from './tokens'

/**
 * 首页内容底部留白：
 * 手机需要留出「浮动迷你播放器 + 底部标签栏 + 底部安全区」；
 * 平板只有悬浮在内容区右下的迷你播放器，留白要小得多，
 * 否则列表底部会空出一大截。
 *
 * 首页外壳会把浮层的实测高度放进 BottomOverlayInset 上下文，
 * 有实测值时优先用它（Android 没有底部安全区，固定令牌会多留一截空白）；
 * 不在首页里（歌单详情等推入页面）时回退到设计令牌。
 */
export const useIOSHomeBottomInset = () => {
  const isPad = useIsPad()
  const measured = useBottomOverlayInset()
  // 首页在设置页会隐藏底部浮层，用 -1 表示「没有浮层」
  if (measured === -1) return 0
  if (measured > 0) return measured
  return isPad ? iosPadBottomInset : iosHomeBottomInset
}
