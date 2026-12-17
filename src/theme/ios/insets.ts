import { Platform, StatusBar } from 'react-native'
import { Navigation } from 'react-native-navigation'

/**
 * iOS 状态栏高度（RNN 原生常量）。
 *
 * 通过 Navigation.push 打开、且 statusBar.drawBehind 的二级页里，
 * RN 的 SafeAreaView 拿不到有效安全区（insets 为 0），
 * 这些页面需要用它手动做顶部避让。
 */
export const getIOSStatusBarHeight = (): number => {
  try {
    const height = Navigation.constantsSync().statusBarHeight || 0
    if (height) return height
  } catch {
    // ignore
  }
  // Android 兜底：RNN 常量拿不到时用 RN 的状态栏高度
  if (Platform.OS == 'android') return StatusBar.currentHeight ?? 0
  // iPad 状态栏高度固定约 24pt；多任务窗口里原生安全区可能返回 0，先给初始兜底
  if (Platform.OS == 'ios' && (Platform as unknown as { isPad?: boolean }).isPad) return 24
  return 0
}
