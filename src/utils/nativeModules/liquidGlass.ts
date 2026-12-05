import {
  NativeModules,
  Platform,
  requireNativeComponent,
  type ColorValue,
  type HostComponent,
  type ViewProps,
} from 'react-native'

export type LiquidGlassEffect = 'regular' | 'clear'

export interface LXGlassViewProps extends ViewProps {
  effect?: LiquidGlassEffect
  glassTintColor?: ColorValue
  cornerRadius?: number
  interactive?: boolean
  /** 调试探针：显示 effect 内部子视图数量与祖先裁剪/透明链 */
  debugInfo?: boolean
  /** 调试探针：在玻璃内部铺棋盘格，用来判断材质是否真的在渲染 */
  debugBackdrop?: boolean
  /** 调试探针：用普通 UIBlurEffect 替代玻璃 */
  debugBlurEffect?: boolean
}

const GlassModule = NativeModules.LXGlassModule as {
  isSupported?: boolean
  build?: string
} | undefined

/**
 * 只在 iOS 26+ 渲染系统原生 UIGlassEffect。
 * 原生代码使用运行时类名/选择器判断，因此 Xcode 16 构建也能在 iOS 26 上使用。
 */
export const isLiquidGlassSupported = Platform.OS == 'ios' && GlassModule?.isSupported === true

/** 原生模块导出的 CFBundleVersion，用于贴包时区分构建 */
export const glassBuildNumber = GlassModule?.build ?? ''

let NativeGlassView: HostComponent<LXGlassViewProps> | null = null

if (isLiquidGlassSupported) {
  try {
    NativeGlassView = requireNativeComponent<LXGlassViewProps>('LXGlassView')
  } catch {
    // 原生 view manager 未注册时退回现有纯色/仿玻璃样式
    NativeGlassView = null
  }
}

export const hasNativeGlassView = NativeGlassView != null

export { NativeGlassView }
