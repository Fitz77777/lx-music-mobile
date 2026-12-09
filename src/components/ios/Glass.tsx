import { memo, useId, useState } from 'react'
import { Platform, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewProps, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import GlassBlur from './GlassBlur'
import NativeGlass from './NativeGlass'

export type GlassIntensity = 'thin' | 'regular' | 'strong'

export interface GlassSurfaceProps extends ViewProps {
  children?: React.ReactNode
  style?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  /** 圆角，默认 22（卡片）；传 999 表示胶囊 */
  radius?: number
  intensity?: GlassIntensity
  /** 是否绘制边缘高光描边 */
  border?: boolean
  /** 是否绘制顶部镜面高光 */
  highlight?: boolean
  /** 投影档位 */
  shadow?: 'none' | 'chip' | 'float' | 'raised'
  /** 覆盖底色（迷你播放器等需要更透的玻璃） */
  fill?: string
  /** Android 上是否启用原生模糊（默认关闭，只给悬浮层用） */
  androidBlur?: boolean
  /** iOS 模糊材质：chrome 用于底部导航/迷你播放器，颜色更稳定 */
  blurMaterial?: 'thin' | 'chrome'
  /** 纯色模式：渲染为不透明卡片，不铺模糊/高光/描边（默认已纯色） */
  solid?: boolean
  /** 显式启用液态玻璃材质（底部 chrome 等少量浮层使用） */
  glass?: boolean
  /** 使用 iOS 26 原生 UIGlassEffect（不支持时保持现有样式） */
  nativeGlass?: boolean
}

/**
 * iOS 26 液态玻璃表面。
 *
 * 项目没有原生模糊库，这里用「半透明底色 + 渐变边缘 + 顶部镜面高光 + 轻投影」
 * 近似 Liquid Glass 的材质。所有参数走 iOS 26 设计令牌，亮暗两套自动切换。
 *
 * 描边 / 镜面高光用 SVG 画在实测尺寸上：圆角必须按实际宽高收敛，
 * 直接把 999 这类「胶囊半径」塞给 SVG 时，部分平台会把描边画成椭圆。
 */
export default memo(({
  children,
  style,
  contentStyle,
  radius = 22,
  intensity = 'regular',
  border = true,
  highlight = true,
  shadow = 'float',
  fill: fillOverride,
  androidBlur = false,
  blurMaterial = 'thin',
  solid = false,
  glass = false,
  nativeGlass = false,
  onLayout: onLayoutProp,
  ...props
}: GlassSurfaceProps) => {
  const { colors, shadow: shadows, isDark } = useIOSTheme()
  const id = useId().replace(/:/g, '')
  const [box, setBox] = useState({ width: 0, height: 0 })
  const isSolid = solid || !glass
  const useNativeGlass = nativeGlass && isLiquidGlassSupported && hasNativeGlassView
  const fill = fillOverride ?? (isSolid
    ? colors.solidCard
    : intensity == 'strong'
      ? colors.glassStrong
      : intensity == 'thin'
        ? colors.glassThin
        : colors.glass)
  const shadowStyle = shadow == 'none' ? null : shadows[shadow]

  const handleLayout = (event: LayoutChangeEvent) => {
    onLayoutProp?.(event)
    const { width, height } = event.nativeEvent.layout
    setBox(prev => (
      Math.abs(width - prev.width) > 0.5 || Math.abs(height - prev.height) > 0.5
        ? { width, height }
        : prev
    ))
  }

  const ready = box.width > 0 && box.height > 0
  // 胶囊半径到实际尺寸后收敛，避免 SVG 描边被画成椭圆
  const svgRadius = Math.max(0, Math.min(radius, box.width / 2, box.height / 2) - 0.5)
  const highlightHeight = box.height * 0.46

  return (
    <View style={[{ borderRadius: radius }, shadowStyle, style]} onLayout={handleLayout} {...props}>
      <View style={{
        flex: 1,
        borderRadius: radius,
        // 原生玻璃的父视图绝对不能裁剪：给 UIVisualEffectView 的父视图加遮罩会让效果失效。
        // 圆角由 effect view 自己绘制，内容另有内层容器负责裁剪。
        overflow: useNativeGlass ? 'visible' : 'hidden',
        // Android 的模糊层会连父级底色一起糊进去，这时候底色改由模糊层上方的 tint 提供
        backgroundColor: useNativeGlass || (androidBlur && !isSolid) ? 'transparent' : fill,
      }}>
        {useNativeGlass
          ? <NativeGlass effect="regular" cornerRadius={radius} />
          : isSolid ? null : <GlassBlur radius={radius} android={androidBlur} tint={androidBlur ? fill : undefined} material={blurMaterial} />}
        {contentStyle
          ? <View style={[contentStyle, useNativeGlass && { borderRadius: radius, overflow: 'hidden' }]}>{children}</View>
          : children}
        {/* 高光/描边必须是「不接收触摸」的：react-native-svg 的 Svg 在 iOS 上
            仍是可命中的视图，直接盖在内容上会让玻璃里的按钮/行全部点不动
            （设置分组、迷你播放器、音源胶囊都是这种结构），
            所以统一包一层 RN 的 View 来吃 pointerEvents。 */}
        {isSolid ? null : <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {highlight && Platform.OS == 'ios' && !isDark && !useNativeGlass && ready
            ? (
                <Svg
                  style={{ position: 'absolute', left: 0, right: 0, top: 0, height: highlightHeight }}
                  width={box.width}
                  height={highlightHeight}
                >
                  <Defs>
                    <LinearGradient id={`${id}-hl`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
                      <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={0} y={0} width={box.width} height={highlightHeight} fill={`url(#${id}-hl)`} />
                </Svg>
              )
            : null}
          {/* 深色模式不画描边：白色描边在深色底上会变成一圈高光 */}
          {Platform.OS == 'android' && border && !isDark && ready
            ? (
                <View style={{
                  ...StyleSheet.absoluteFillObject,
                  borderRadius: radius,
                  borderWidth: 1,
                  borderColor: colors.rowSeparator,
                }} />
              )
            : null}
          {border && Platform.OS == 'ios' && !isDark && ready
            ? (
                <Svg style={StyleSheet.absoluteFill} width={box.width} height={box.height}>
                  <Defs>
                    <LinearGradient id={`${id}-bd`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={colors.glassHighlight} stopOpacity={0.95} />
                      <Stop offset="0.45" stopColor={colors.glassBorder} stopOpacity={0.35} />
                      <Stop offset="1" stopColor={colors.glassBorder} stopOpacity={0.75} />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x={0.5}
                    y={0.5}
                    width={Math.max(0, box.width - 1)}
                    height={Math.max(0, box.height - 1)}
                    rx={svgRadius}
                    ry={svgRadius}
                    fill="none"
                    stroke={`url(#${id}-bd)`}
                    strokeWidth={1}
                  />
                </Svg>
              )
            : null}
        </View>}
      </View>
    </View>
  )
})
