import { createContext, useContext } from 'react'

/**
 * 首页底部浮层（迷你播放器 + 底部标签栏 / 平板迷你播放器）的高度。
 *
 * 手机和平板外壳把播放器与标签栏绝对定位覆盖在页面之上（沉浸式底栏），
 * 页面里 `bottom: 0` 的浮层（如在线列表多选操作条）会被它们盖住，
 * 需要往上抬这个高度才能露出来。其它页面（歌单详情等）没有浮层，默认 0。
 */
const BottomOverlayInsetContext = createContext(0)

export const BottomOverlayInsetProvider = BottomOverlayInsetContext.Provider

export const useBottomOverlayInset = () => useContext(BottomOverlayInsetContext)
