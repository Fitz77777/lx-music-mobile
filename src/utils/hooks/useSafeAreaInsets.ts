import { createContext, useContext, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'

import { getIOSStatusBarHeight } from '@/theme/ios/insets'
import { getMeasuredSafeAreaTop, subscribeSafeAreaTop } from '@/theme/ios/safeArea'

/**
 * iPhone / Android 手机安全区。
 *
 * iOS 优先用 `<SafeAreaProbe />` 实测的顶部安全区（RNN 的 statusBarHeight 在
 * iOS 13+ 常为 0）；还没测到时回退 RNN 常量。底部按 iPhone 的 Home Indicator
 * 处理（iPhone 17 为 34pt）。
 *
 * 只用于全屏推入页；首页外壳仍然由 SafeAreaView 处理。
 */
/**
 * 顶部安全区覆盖：平板推入页只占右侧内容区（起点已经在状态栏下方），
 * 页内不应该再补一次状态栏高度，这时由外壳提供 0。
 */
export const SafeAreaTopOverrideContext = createContext<number | undefined>(undefined)
export const SafeAreaTopOverrideProvider = SafeAreaTopOverrideContext.Provider

export const useSafeAreaInsets = () => {
  const measuredTop = useSyncExternalStore(subscribeSafeAreaTop, getMeasuredSafeAreaTop, getMeasuredSafeAreaTop)
  const override = useContext(SafeAreaTopOverrideContext)
  return {
    top: override ?? (measuredTop || getIOSStatusBarHeight()),
    bottom: Platform.OS == 'ios' ? 34 : 0,
  }
}

export default useSafeAreaInsets
