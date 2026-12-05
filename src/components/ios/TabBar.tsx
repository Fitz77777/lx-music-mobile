import { memo, useEffect, useId, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { glassBuildNumber, hasNativeGlassView, isLiquidGlassSupported } from '@/utils/nativeModules/liquidGlass'
import IOSIcon from './Icon'
import NativeGlass from './NativeGlass'
import IOSText from './Text'

export interface TabBarItem {
  id: string
  label: string
  icon: string
}

export interface TabBarProps {
  items: readonly TabBarItem[]
  activeId: string
  onChange: (id: string) => void
  style?: StyleProp<ViewStyle>
}

const TAB_HEIGHT = 62
const TAB_PADDING = 4

const TAB_ICONS: Record<string, (color: string, size: number, strokeWidth: number) => JSX.Element> = {
  // 推荐：星形
  home: (color, size, strokeWidth) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"
        stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round"
      />
    </Svg>
  ),
  // 歌单：四宫格
  album: (color, size, strokeWidth) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke={color} strokeWidth={strokeWidth} />
      <Rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke={color} strokeWidth={strokeWidth} />
      <Rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke={color} strokeWidth={strokeWidth} />
      <Rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke={color} strokeWidth={strokeWidth} />
    </Svg>
  ),
  // 排行榜：柱状图
  leaderboard: (color, size, strokeWidth) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 20v-8M12 20V4M18 20V9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  ),
  // 我的：人像
  love: (color, size, strokeWidth) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={strokeWidth} />
      <Path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  ),
}

const TabIcon = ({ name, color, size, strokeWidth }: { name: string, color: string, size: number, strokeWidth: number }) => {
  const draw = TAB_ICONS[name]
  return draw ? draw(color, size, strokeWidth) : <IOSIcon name={name} size={size} color={color} />
}

/**
 * iOS 26 悬浮标签栏（原型 .tabbar / .tab-glass）：
 *
 * 容器本身几乎透明（白色 22%），只靠真实背景模糊 + 顶部 1px 镜面高光，
 * 选中项背后是一块更亮的液态玻璃胶囊（白色 32%），带顶部强高光、底部弱高光
 * 与外侧投影；切换时胶囊先横向拉伸（1.18 × 0.9）再回弹滑到新位置。
 */
export default memo(({ items, activeId, onChange, style }: TabBarProps) => {
  const { colors, accent } = useIOSTheme()
  const useNativeGlass = isLiquidGlassSupported && hasNativeGlassView
  const id = useId().replace(/:/g, '')
  const [barWidth, setBarWidth] = useState(0)
  const [pressedId, setPressedId] = useState<string | null>(null)
  const index = Math.max(0, items.findIndex(item => item.id == activeId))
  const slide = useRef(new Animated.Value(index)).current
  const stretchX = useRef(new Animated.Value(1)).current
  const stretchY = useRef(new Animated.Value(1)).current
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      slide.setValue(index)
      return
    }
    Animated.parallel([
      // 原型 .tab-glass 的 transition: transform .55s cubic-bezier(.3,1.4,.5,1)
      Animated.spring(slide, {
        toValue: index,
        useNativeDriver: true,
        damping: 15,
        stiffness: 170,
        mass: 1,
      }),
      // .tabbar.moving .tab-glass { scale: 1.18 .9 }，约 220ms 后回弹
      Animated.sequence([
        Animated.timing(stretchX, { toValue: 1.18, duration: 130, useNativeDriver: true }),
        Animated.spring(stretchX, { toValue: 1, useNativeDriver: true, damping: 13, stiffness: 200, mass: 0.8 }),
      ]),
      Animated.sequence([
        Animated.timing(stretchY, { toValue: 0.9, duration: 130, useNativeDriver: true }),
        Animated.spring(stretchY, { toValue: 1, useNativeDriver: true, damping: 13, stiffness: 200, mass: 0.8 }),
      ]),
    ]).start()
  }, [index, slide, stretchX, stretchY])

  const itemWidth = barWidth > 0 ? (barWidth - TAB_PADDING * 2) / items.length : 0

  return (
    <View
      onLayout={e => {
        const { width } = e.nativeEvent.layout
        if (Math.abs(width - barWidth) > 0.5) setBarWidth(width)
      }}
      style={[{
        height: TAB_HEIGHT,
        borderRadius: 999,
        // 原生玻璃的父视图不能裁剪，否则 UIGlassEffect 不渲染；圆角交给原生 effect view
        overflow: useNativeGlass ? 'visible' : 'hidden',
        backgroundColor: useNativeGlass ? 'transparent' : colors.tabBarBackground,
        shadowColor: '#000000',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
      }, style]}
    >
      {useNativeGlass
        ? <NativeGlass effect="regular" cornerRadius={999} debugBackdrop debugBlurEffect />
        : (
            <>
              {/* 顶部镜面高光：让玻璃看起来有厚度 */}
              <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
                <Defs>
                  <LinearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
                    <Stop offset="0.30" stopColor="#FFFFFF" stopOpacity={0.03} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-sheen)`} />
              </Svg>
            </>
          )}
              {/* 1px 内描边：上亮下暗，模拟玻璃边缘的透镜折射 */}
              <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
                <Defs>
                  <LinearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
                    <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.08} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.18} />
                  </LinearGradient>
                </Defs>
                <Rect
                  x={0.5} y={0.5} width="99%" height="99%"
                  rx={TAB_HEIGHT / 2 - 0.5} ry={TAB_HEIGHT / 2 - 0.5}
                  fill="none" stroke={`url(#${id}-rim)`} strokeWidth={1}
                />
              </Svg>

      {itemWidth > 0
        ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: TAB_PADDING,
                top: TAB_PADDING,
                bottom: TAB_PADDING,
                width: itemWidth,
                borderRadius: 999,
                overflow: useNativeGlass ? 'visible' : 'hidden',
                backgroundColor: useNativeGlass ? 'transparent' : colors.tabSelected,
                transform: [{
                  translateX: slide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, itemWidth],
                  }),
                }, { scaleX: stretchX }, { scaleY: stretchY }],
              }}
            >
              {useNativeGlass
                ? <NativeGlass effect="clear" cornerRadius={999} />
                : (
                    <>
                      {/* 选中胶囊的液态玻璃：顶部强高光 + 底部弱高光 + 内外轻微明暗 */}
                      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
                        <Defs>
                          <LinearGradient id={`${id}-cap-gloss`} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
                            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.08} />
                            <Stop offset="1" stopColor="#000000" stopOpacity={0.08} />
                          </LinearGradient>
                          <LinearGradient id={`${id}-cap-rim`} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.98} />
                            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.32} />
                            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.7} />
                          </LinearGradient>
                        </Defs>
                        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}-cap-gloss)`} />
                        <Rect
                          x={0.5} y={0.5} width="99%" height="99%"
                          rx={(TAB_HEIGHT - TAB_PADDING * 2) / 2 - 0.5} ry={(TAB_HEIGHT - TAB_PADDING * 2) / 2 - 0.5}
                          fill="none" stroke={`url(#${id}-cap-rim)`} strokeWidth={1}
                        />
                      </Svg>
                    </>
                  )}
            </Animated.View>
          )
        : null}
      <View style={{ flex: 1, flexDirection: 'row', padding: TAB_PADDING }}>
        {
          items.map(item => {
            const active = item.id == activeId
            const color = active ? accent : colors.secondaryLabel
            const pressed = pressedId == item.id
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPressIn={() => { setPressedId(item.id) }}
                onPressOut={() => { setPressedId(null) }}
                onPress={() => {
                  if (active) return
                  onChange(item.id)
                }}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  height: '100%',
                  borderRadius: 999,
                }}
              >
                <View style={{ transform: [{ scale: pressed ? 0.86 : 1 }] }}>
                  <TabIcon name={item.icon} color={color} size={25} strokeWidth={active ? 2.4 : 2} />
                </View>
                <IOSText
                  size={11}
                  weight="600"
                  color={color}
                  numberOfLines={1}
                  style={{ letterSpacing: 0, lineHeight: 12 }}
                >{item.label}</IOSText>
              </Pressable>
            )
          })
        }
      </View>
      {/* 构建标识：每个包唯一，贴包验收时用来确认装的是哪一版 */}
      {glassBuildNumber
        ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: 6,
                bottom: 2,
                paddingHorizontal: 3,
                borderRadius: 3,
                backgroundColor: 'rgba(0,0,0,0.45)',
              }}
            >
              <IOSText style={{ fontSize: 8, lineHeight: 10, color: '#FFFFFF' }}>{`b${glassBuildNumber}`}</IOSText>
            </View>
          )
        : null}
    </View>
  )
})
