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
  /** 只圆上边两角（底部面板用） */
  topCornersOnly?: boolean
  interactive?: boolean
}

const GlassModule = NativeModules.LXGlassModule as {
  isSupported?: boolean
  build?: string
} | undefined

/**
 * 只在 iOS 26+ 渲染系统原生 UIGlassEffect。
 * 原生代码使用运行时类名判断，因此旧 Xcode 构建也能在 iOS 26 上使用。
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
