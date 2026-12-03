import { Platform } from 'react-native'

import { getIOSStatusBarHeight } from '@/theme/ios/insets'

/**
 * iPhone / Android 手机安全区。
 *
 * 项目没有引入 react-native-safe-area-context，二级页的 RN SafeAreaView
 * 在 RNN push 出来的页面里也拿不到有效 inset。这里统一用 RNN 原生常量取
 * 顶部状态栏高度，底部按 iPhone 的 Home Indicator 处理（iPhone 17 为 34pt）。
 *
 * 只用于全屏推入页；首页外壳仍然由 SafeAreaView 处理。
 */
export const useSafeAreaInsets = () => {
  return {
    top: getIOSStatusBarHeight(),
    bottom: Platform.OS == 'ios' ? 34 : 0,
  }
}

export default useSafeAreaInsets
