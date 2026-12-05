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
}

const GlassModule = NativeModules.LXGlassModule as {
  isSupported?: boolean
  build?: string
  platform?: string
  designCompatibility?: boolean
} | undefined

/**
 * 只在 iOS 26+ 渲染系统原生 UIGlassEffect。
 * 原生代码使用运行时类名/选择器判断，因此 Xcode 16 构建也能在 iOS 26 上使用。
 */
export const isLiquidGlassSupported = Platform.OS == 'ios' && GlassModule?.isSupported === true

export const glassDebugInfo = {
  build: GlassModule?.build ?? '',
  platform: GlassModule?.platform ?? '',
  designCompatibility: GlassModule?.designCompatibility === true,
}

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
